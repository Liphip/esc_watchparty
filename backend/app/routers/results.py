import json
import math
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Act, FinalRanking, Participant, Rating
from ..schemas import (
    Awards,
    LeaderboardEntry,
    Participation,
    PerActStats,
    ResultsOut,
    VoterStats,
)
from .rooms import _get_room_or_404

router = APIRouter()

# ESC points table: index = rank (1-based), value = points
ESC_POINTS = {1: 12, 2: 10, 3: 8, 4: 7, 5: 6, 6: 5, 7: 4, 8: 3, 9: 2, 10: 1}


def _stdev(values: List[float]) -> float:
    """Population standard deviation."""
    n = len(values)
    if n < 2:
        return 0.0
    mean = sum(values) / n
    variance = sum((v - mean) ** 2 for v in values) / n
    return math.sqrt(variance)


def _mean(values: List[float]) -> float:
    return sum(values) / len(values) if values else 0.0


def _overall(r: Rating) -> float:
    return (r.song_score + r.vocals_score + r.staging_score + r.esc_factor_score + r.meme_potential_score) / 5.0


@router.get("")
def get_results(
    room_code: str,
    x_admin_token: str = Header(default=""),
    db: Session = Depends(get_db),
) -> ResultsOut:
    room = _get_room_or_404(room_code, db)

    is_admin = x_admin_token == room.admin_token
    if not room.reveal_results and not is_admin:
        raise HTTPException(status_code=403, detail="Results not yet revealed")

    acts = db.query(Act).filter(Act.room_id == room.id).order_by(Act.running_order).all()
    participants = db.query(Participant).filter(Participant.room_id == room.id).all()
    ratings = db.query(Rating).filter(Rating.room_id == room.id).all()
    final_rankings = db.query(FinalRanking).filter(FinalRanking.room_id == room.id).all()

    act_map = {a.id: a for a in acts}
    participant_map = {p.id: p for p in participants}

    # ── ESC Leaderboard (from Top10 votes) ───────────────────────────────────
    act_points: Dict[int, int] = {a.id: 0 for a in acts}
    for fr in final_rankings:
        rankings: List[int] = json.loads(fr.rankings or "[]")
        for rank_idx, act_id in enumerate(rankings):
            rank = rank_idx + 1  # 1-based
            pts = ESC_POINTS.get(rank, 0)
            if act_id in act_points:
                act_points[act_id] += pts

    sorted_acts = sorted(acts, key=lambda a: act_points[a.id], reverse=True)
    leaderboard: List[LeaderboardEntry] = []
    for rank, act in enumerate(sorted_acts, start=1):
        leaderboard.append(
            LeaderboardEntry(
                act_id=act.id,
                country=act.country,
                artist=act.artist,
                title=act.title,
                total_points=act_points[act.id],
                rank=rank,
            )
        )

    # ── Per-act statistics ────────────────────────────────────────────────────
    ratings_by_act: Dict[int, List[Rating]] = {a.id: [] for a in acts}
    for r in ratings:
        ratings_by_act[r.act_id].append(r)

    per_act_stats: List[PerActStats] = []
    for act in acts:
        act_ratings = ratings_by_act[act.id]
        if act_ratings:
            avg_song = _mean([r.song_score for r in act_ratings])
            avg_vocals = _mean([r.vocals_score for r in act_ratings])
            avg_staging = _mean([r.staging_score for r in act_ratings])
            avg_esc_factor = _mean([r.esc_factor_score for r in act_ratings])
            avg_meme = _mean([r.meme_potential_score for r in act_ratings])
            overalls = [_overall(r) for r in act_ratings]
            avg_overall = _mean(overalls)
            polarization = _stdev(overalls)
        else:
            avg_song = avg_vocals = avg_staging = avg_esc_factor = avg_meme = avg_overall = 0.0
            polarization = 0.0

        trigger_counts: Dict[str, int] = {}
        for r in act_ratings:
            for t in json.loads(r.triggers or "[]"):
                trigger_counts[t] = trigger_counts.get(t, 0) + 1

        per_act_stats.append(
            PerActStats(
                act_id=act.id,
                country=act.country,
                avg_song=round(avg_song, 2),
                avg_vocals=round(avg_vocals, 2),
                avg_staging=round(avg_staging, 2),
                avg_esc_factor=round(avg_esc_factor, 2),
                avg_meme=round(avg_meme, 2),
                avg_overall=round(avg_overall, 2),
                polarization=round(polarization, 2),
                trigger_counts=trigger_counts,
            )
        )

    # ── Voter statistics ──────────────────────────────────────────────────────
    # harshness = average of participant's overall scores across all acts
    # contrarian = average absolute deviation from group mean per act
    act_overall_means: Dict[int, float] = {}
    for act in acts:
        act_ratings = ratings_by_act[act.id]
        if act_ratings:
            act_overall_means[act.id] = _mean([_overall(r) for r in act_ratings])

    ratings_by_participant: Dict[int, List[Rating]] = {p.id: [] for p in participants}
    for r in ratings:
        ratings_by_participant[r.participant_id].append(r)

    voter_stats: List[VoterStats] = []
    for p in participants:
        p_ratings = ratings_by_participant[p.id]
        if p_ratings:
            harshness = _mean([_overall(r) for r in p_ratings])
            deviations = [
                abs(_overall(r) - act_overall_means[r.act_id])
                for r in p_ratings
                if r.act_id in act_overall_means
            ]
            contrarian = _mean(deviations) if deviations else 0.0
        else:
            harshness = 0.0
            contrarian = 0.0

        voter_stats.append(
            VoterStats(
                participant_id=p.id,
                display_name=p.display_name,
                harshness_score=round(harshness, 2),
                contrarian_score=round(contrarian, 2),
            )
        )

    # ── Awards ────────────────────────────────────────────────────────────────
    stats_with_ratings = [s for s in per_act_stats if s.avg_overall > 0]

    most_chaotic_act: Optional[str] = None
    most_polarizing_act: Optional[str] = None
    robbed_act: Optional[str] = None
    most_meme_worthy_act: Optional[str] = None

    if stats_with_ratings:
        # Most chaotic = highest meme + polarization combined
        most_chaotic = max(stats_with_ratings, key=lambda s: s.avg_meme + s.polarization)
        most_chaotic_act = act_map[most_chaotic.act_id].country

        # Most polarizing = highest standard deviation
        most_polarizing = max(stats_with_ratings, key=lambda s: s.polarization)
        most_polarizing_act = act_map[most_polarizing.act_id].country

        # Robbed = high category scores but low ESC points
        def robbed_score(s: PerActStats) -> float:
            esc_pts = act_points.get(s.act_id, 0)
            return s.avg_overall - (esc_pts / 12.0)  # normalise pts

        robbed = max(stats_with_ratings, key=robbed_score)
        robbed_act = act_map[robbed.act_id].country

        most_meme = max(stats_with_ratings, key=lambda s: s.avg_meme)
        most_meme_worthy_act = act_map[most_meme.act_id].country

    harshest_voter: Optional[str] = None
    kindest_voter: Optional[str] = None
    most_contrarian_voter: Optional[str] = None

    voters_with_ratings = [v for v in voter_stats if v.harshness_score > 0]
    if voters_with_ratings:
        harshest_voter = min(voters_with_ratings, key=lambda v: v.harshness_score).display_name
        kindest_voter = max(voters_with_ratings, key=lambda v: v.harshness_score).display_name

    voters_with_contrarian = [v for v in voter_stats if v.contrarian_score > 0]
    if voters_with_contrarian:
        most_contrarian_voter = max(voters_with_contrarian, key=lambda v: v.contrarian_score).display_name

    awards = Awards(
        most_chaotic_act=most_chaotic_act,
        most_polarizing_act=most_polarizing_act,
        robbed_act=robbed_act,
        most_meme_worthy_act=most_meme_worthy_act,
        harshest_voter=harshest_voter,
        kindest_voter=kindest_voter,
        most_contrarian_voter=most_contrarian_voter,
    )

    participation = Participation(
        total_participants=len(participants),
        top10_submitted_count=len(final_rankings),
        ratings_count=len(ratings),
    )

    return ResultsOut(
        leaderboard=leaderboard,
        per_act_stats=per_act_stats,
        voter_stats=voter_stats,
        awards=awards,
        participation=participation,
    )
