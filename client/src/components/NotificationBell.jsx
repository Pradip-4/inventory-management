import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Bell } from 'lucide-react';
import api from '../api';

function timeAgo(date) {
  const seconds = Math.round((new Date(date) - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  for (const [unit, size] of [['day', 86400], ['hour', 3600], ['minute', 60]]) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  }
  return 'just now';
}

export default function NotificationBell() {
  const [data, setData] = useState({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    try {
      const res = await api.get('/notifications');
      setData(res.data);
    } catch {
      // the bell stays quiet if the server is busy
    }
  }, []);

  // Check for new notifications every minute, only while this tab is visible
  useEffect(() => {
    load();
    const timer = setInterval(() => { if (!document.hidden) load(); }, 60000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function openItem(n) {
    setOpen(false);
    if (n.link) navigate(n.link);
    if (!n.read) api.patch(`/notifications/${n._id}/read`).then(load).catch(() => {});
  }

  async function readAll() {
    await api.patch('/notifications/read-all');
    load();
  }

  return (
    <div className="bell" ref={ref}>
      <button type="button" className="bell-btn" aria-haspopup="true" aria-expanded={open}
        aria-label={`Notifications, ${data.unread} unread`}
        onClick={() => { if (!open) load(); setOpen(!open); }}>
        <Bell size={20} aria-hidden="true" />
        {data.unread > 0 && <span className="bell-count">{data.unread > 9 ? '9+' : data.unread}</span>}
      </button>

      {open && (
        <div className="menu notes">
          <div className="notes-head">
            <strong>Notifications</strong>
            {data.unread > 0 && (
              <button type="button" className="link-btn" onClick={readAll}>Mark all as read</button>
            )}
          </div>
          {data.items.length === 0 ? (
            <p className="search-note">Nothing new. You are all caught up.</p>
          ) : (
            data.items.map((n) => (
              <button type="button" key={n._id} className={`note ${n.read ? '' : 'unread'}`}
                onClick={() => openItem(n)}>
                <strong>{n.title}</strong>
                <span>{n.body}</span>
                <small>{timeAgo(n.createdAt)}</small>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}