import QRCode from 'qrcode'
import { useEffect, useState } from 'react'

export function QRCodeBox({ uri }: { uri: string }) {
  const [src, setSrc] = useState('')
  useEffect(() => { void QRCode.toDataURL(uri, { margin: 1, width: 200 }).then(setSrc) }, [uri])
  return src ? <img src={src} alt="Código QR para tu app autenticadora" width={200} height={200} style={{ background: '#fff', borderRadius: 8 }} /> : null
}
