import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Search } from 'lucide-react';
import api from '../api';

export default function SearchBox() {
  const [text, setText] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const term = text.trim();

  // Pressing "/" anywhere jumps to the search box
  useEffect(() => {
    const onKey = (e) => {
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
      if (e.key === '/' && !typing) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // Close the results when clicking elsewhere
  useEffect(() => {
    const onClick = (e) => { if (!boxRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  // Live results, 250 ms after typing stops
  useEffect(() => {
    if (term.length < 2) return;
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get('/stock', { params: { search: term, page: 1, limit: 6 } });
        if (!cancelled) setResults(data.items ?? []);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [term]);

  function go(search) {
    navigate(`/stock?search=${encodeURIComponent(search)}`);
    setOpen(false);
    inputRef.current?.blur();
  }

  function submit(e) {
    e.preventDefault();
    if (term) go(term);
  }

  const showPanel = open && term.length >= 2;

  return (
    <div className="search" ref={boxRef}>
      <form role="search" className="search-field" onSubmit={submit}>
        <Search size={18} aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={text}
          placeholder="Search products or SKU"
          aria-label="Search products"
          onChange={(e) => { setText(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => { if (e.key === 'Escape') { setOpen(false); e.currentTarget.blur(); } }}
        />
        {!text && <kbd aria-hidden="true">/</kbd>}
      </form>

      {showPanel && (
        <div className="search-results">
          {loading && <p className="search-note">Searching…</p>}
          {!loading && results.length === 0 && (
            <p className="search-note">No products match “{term}”.</p>
          )}
          {!loading && results.map((r) => (
            <button type="button" key={r._id} onClick={() => go(r.product?.name ?? term)}>
              <span>
                <strong>{r.product?.name}</strong>
                <small>{r.store?.name}</small>
              </span>
              <span className={`badge ${r.qty <= r.minQty ? 'low' : 'ok'}`}>
                {r.qty} {r.product?.unit}
              </span>
            </button>
          ))}
          {!loading && results.length > 0 && (
            <p className="search-note">Press Enter to see all matches.</p>
          )}
        </div>
      )}
    </div>
  );
}