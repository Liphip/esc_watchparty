import { QRCodeSVG } from 'qrcode.react'

export default function QRCodeDisplay({ url }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{
        display: 'inline-block',
        background: '#fff',
        padding: '16px',
        borderRadius: '12px',
        border: '2px solid #ffd700',
        marginBottom: '12px',
      }}>
        <QRCodeSVG value={url} size={200} />
      </div>
      <p style={{ color: '#ccc', fontSize: '0.85rem', wordBreak: 'break-all' }}>{url}</p>
    </div>
  )
}
