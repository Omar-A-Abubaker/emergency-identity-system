import { Info, MapPin, Mic, Paperclip, Search, Send, Square, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ChatMessageBubble } from '../components/ChatMessageBubble.jsx';
import { UserProfileModal } from '../components/UserProfileModal.jsx';

export function ChatPage({ token, currentUser, initialAction, onClearInitialAction, onUnauthorized }) {
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [profileUser, setProfileUser] = useState(null);

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const fileInputRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!token) return;
    fetch('/api/chat/users', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (res.status === 401) {
          onUnauthorized?.();
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        const list = data.users || [];
        setUsers(list);

        if (initialAction?.targetUserId) {
          const target = list.find((u) => u.id === initialAction.targetUserId);
          if (target) {
            setSelectedUser(target);
            if (initialAction.type === 'location') {
              sendLocationToUser(target.id);
            } else if (initialAction.type === 'audio') {
              startRecording(target.id);
            }
          }
          onClearInitialAction?.();
        }
      });
  }, [token]);

  useEffect(() => {
    if (!selectedUser || !token) return;

    const loadMessages = () => {
      fetch(`/api/chat/messages/${selectedUser.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => res.json())
        .then((data) => setMessages(data.messages || []));
    };

    loadMessages();
    const timer = setInterval(loadMessages, 3000);
    return () => clearInterval(timer);
  }, [selectedUser, token]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);
  const handleSendText = async (e) => {
    e.preventDefault();
    if (!text.trim() || !selectedUser) return;
    setSending(true);
    try {
      const formData = new FormData();
      formData.append('receiverId', selectedUser.id);
      formData.append('msgType', 'text');
      formData.append('content', text.trim());

      const res = await fetch('/api/chat/messages', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [...prev, data.message]);
        setText('');
      }
    } finally {
      setSending(false);
    }
  };

  const sendLocationToUser = (targetId = selectedUser?.id) => {
    if (!targetId || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const formData = new FormData();
      formData.append('receiverId', targetId);
      formData.append('msgType', 'location');
      formData.append('content', 'موقعي الجغرافي المباشر');
      formData.append('latitude', String(pos.coords.latitude));
      formData.append('longitude', String(pos.coords.longitude));

      const res = await fetch('/api/chat/messages', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [...prev, data.message]);
      }
    });
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !selectedUser) return;

    const formData = new FormData();
    formData.append('receiverId', selectedUser.id);
    formData.append('msgType', 'file');
    formData.append('file', file);

    const res = await fetch('/api/chat/messages', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    if (res.ok) {
      const data = await res.json();
      setMessages((prev) => [...prev, data.message]);
    }
    e.target.value = '';
  };

  const startRecording = async (targetId = selectedUser?.id) => {
    if (!targetId) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const formData = new FormData();
        formData.append('receiverId', targetId);
        formData.append('msgType', 'audio');
        formData.append('file', blob, 'voice-note.webm');

        const res = await fetch('/api/chat/messages', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
        if (res.ok) {
          const data = await res.json();
          setMessages((prev) => [...prev, data.message]);
        }
        stream.getTracks().forEach((t) => t.stop());
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      alert('يرجى السماح للمتصفح باستخدام المايكروفون');
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  };

  const filteredUsers = users.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name?.toLowerCase().includes(q) ||
      u.nationalId?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q)
    );
  });
  return (
    <div dir="rtl" className="grid h-[78vh] grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:grid-cols-3">
      <aside className="flex flex-col border-l border-slate-200 bg-slate-50/70">
        <div className="space-y-3 border-b border-slate-200 p-4">
          <div className="flex items-center gap-2 text-[#0f4c5c]">
            <Users className="h-5 w-5" />
            <h2 className="text-base font-bold">المستخدمون ({filteredUsers.length})</h2>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 right-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالاسم أو الرقم الوطني..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-9 pl-3 text-xs focus:border-[#0f4c5c] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
          {filteredUsers.map((u) => {
            const isSelected = selectedUser?.id === u.id;
            return (
              <div
                key={u.id}
                onClick={() => setSelectedUser(u)}
                className={`flex cursor-pointer items-center justify-between gap-2 p-3.5 transition ${
                  isSelected ? 'bg-[#e6f0f2]' : 'hover:bg-white'
                }`}
              >
                <div className="flex items-center gap-2.5 overflow-hidden">
                  {u.avatarUrl ? (
                    <img src={u.avatarUrl} alt={u.name} className="h-10 w-10 shrink-0 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0f4c5c] text-sm font-bold text-white">
                      {u.name?.[0] || 'م'}
                    </div>
                  )}
                  <div className="truncate">
                    <p className="truncate text-sm font-bold text-slate-900">{u.name}</p>
                    <p className="truncate text-[11px] text-slate-500">
                      {u.nationalId ? `وطني: ${u.nationalId}` : u.email}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  title="معلومات المستخدم"
                  onClick={(e) => {
                    e.stopPropagation();
                    setProfileUser(u);
                  }}
                  className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#0f4c5c] shadow-sm hover:bg-slate-100"
                >
                  <Info className="ml-1 inline h-3.5 w-3.5" />
                  <span>معلوماته</span>
                </button>
              </div>
            );
          })}
        </div>
      </aside>

      <section className="flex flex-col bg-slate-100/50 md:col-span-2">
        {selectedUser ? (
          <>
            <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{selectedUser.name}</h3>
                <p className="text-[11px] text-slate-500">{selectedUser.country || 'الأردن'}</p>
              </div>
              <button
                type="button"
                onClick={() => setProfileUser(selectedUser)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
              >
                <Info className="h-4 w-4 text-[#0f4c5c]" />
                <span>عرض معلومات المستخدم</span>
              </button>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.length === 0 ? (
                <p className="pt-12 text-center text-xs text-slate-400">
                  ابدأ المحادثة مع {selectedUser.name} الآن...
                </p>
              ) : (
                messages.map((m) => (
                  <ChatMessageBubble key={m.id} msg={m} isMine={m.senderId === currentUser?.id} />
                ))
              )}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={handleSendText} className="flex items-center gap-2 border-t border-slate-200 bg-white p-3">
              <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />

              <button
                type="button"
                title="إرفاق مستند أو ملف"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-[#0f4c5c]"
              >
                <Paperclip className="h-5 w-5" />
              </button>

              <button
                type="button"
                title="إرسال موقعي الحالي"
                onClick={() => sendLocationToUser()}
                className="rounded-lg p-2 text-slate-500 hover:bg-emerald-50 hover:text-emerald-600"
              >
                <MapPin className="h-5 w-5" />
              </button>

              <button
                type="button"
                title={isRecording ? 'إيقاف وإرسال الصوت' : 'تسجيل رسالة صوتية'}
                onClick={() => (isRecording ? stopRecording() : startRecording())}
                className={`rounded-lg p-2 transition ${
                  isRecording ? 'animate-pulse bg-rose-600 text-white' : 'text-slate-500 hover:bg-rose-50 hover:text-rose-600'
                }`}
              >
                {isRecording ? <Square className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>

              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={isRecording ? 'جاري تسجيل الصوت... اضغط المربع للإرسال' : 'اكتب رسالتك هنا...'}
                disabled={isRecording}
                className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm focus:border-[#0f4c5c] focus:bg-white focus:outline-none"
              />

              <button
                type="submit"
                disabled={sending || !text.trim() || isRecording}
                className="inline-flex items-center gap-1 rounded-xl bg-[#0f4c5c] px-4 py-2 text-xs font-bold text-white hover:bg-[#0b3945] disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                <span>إرسال</span>
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center text-slate-400">
            <Users className="h-12 w-12 opacity-40" />
            <p className="mt-2 text-sm">اختر مستخدماً من القائمة لبدء المحادثة أو عرض معلوماته</p>
          </div>
        )}
      </section>

      <UserProfileModal user={profileUser} onClose={() => setProfileUser(null)} />
    </div>
  );
}
