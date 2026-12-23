import { ExternalLink, FileText, MapPin } from 'lucide-react';

export function ChatMessageBubble({ msg, isMine }) {
  const timeStr = new Date(msg.createdAt).toLocaleTimeString('ar-JO', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const mapLink =
    msg.latitude && msg.longitude
      ? `https://google.com` + `/maps?q=${msg.latitude},${msg.longitude}`
      : null;

  return (
    <div className={`flex ${isMine ? 'justify-start' : 'justify-end'}`}>
      <div
        className={`max-w-[78%] space-y-1.5 rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
          isMine
            ? 'rounded-tr-none bg-[#0f4c5c] text-white'
            : 'rounded-tl-none border border-slate-200 bg-white text-slate-800'
        }`}
      >
        {msg.msgType === 'text' && <p className="leading-relaxed">{msg.content}</p>}

        {msg.msgType === 'location' && (
          <div className="space-y-2">
            <p className="font-bold">{msg.content || 'موقعي الجغرافي الحالي'}</p>
            {mapLink && (
              <a
                href={mapLink}
                target="_blank"
                rel="noreferrer"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                  isMine ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>فتح الموقع على الخريطة</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}

        {msg.msgType === 'audio' && msg.fileUrl && (
          <div className="space-y-1">
            <p className="text-xs opacity-85">رسالة صوتية</p>
            <audio controls src={msg.fileUrl} className="h-9 max-w-[230px]" />
          </div>
        )}

        {msg.msgType === 'file' && msg.fileUrl && (
          <a
            href={msg.fileUrl}
            target="_blank"
            rel="noreferrer"
            className={`flex items-center gap-2 rounded-lg p-2 text-xs font-bold ${
              isMine ? 'bg-white/15 text-white hover:bg-white/25' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
            }`}
          >
            <FileText className="h-4 w-4 shrink-0" />
            <span className="truncate">{msg.fileName || 'مستند مرفق'}</span>
          </a>
        )}

        <p className={`text-[10px] ${isMine ? 'text-sky-200' : 'text-slate-400'}`}>{timeStr}</p>
      </div>
    </div>
  );
}
