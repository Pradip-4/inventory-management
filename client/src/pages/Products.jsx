import { useEffect, useState } from 'react';
import api from '../api';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

const UNITS = ['pcs', 'box', 'ream', 'bottle', 'set', 'pair', 'kg', 'litre'];

// Dialog form for editing one product
function ProductForm({ product, categories, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    name: product.name, unit: product.unit, category: product.category?._id ?? '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onSubmit(form);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="modal-body" style={{ padding: 0 }}>
      <label>SKU<input value={product.sku} disabled /></label>
      <label>Name<input name="name" value={form.name} onChange={change} required autoFocus /></label>
      <label>
        Category
        <select name="category" value={form.category} onChange={change} required>
          <option value="">Choose a category</option>
          {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
      </label>
      <label>Unit<input name="unit" list="units" value={form.unit} onChange={change} required /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="modal-actions">
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
      </div>
    </form>
  );
}

// Dialog form for renaming a category
function RenameForm({ category, onSubmit, onCancel }) {
  const [name, setName] = useState(category.name);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onSubmit(name);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="modal-body" style={{ padding: 0 }}>
      <label>Category name<input value={name} onChange={(e) => setName(e.target.value)} required autoFocus /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="modal-actions">
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </div>
    </form>
  );
}

export default function Products() {
  const isCentral = ['ADMIN', 'CENTRAL_MANAGER'].includes(localStorage.getItem('role'));

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [refresh, setRefresh] = useState(0);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState({ text: '', isError: false });
  const [dialog, setDialog] = useState(null); // { type: 'edit' | 'remove' | 'rename', item }
  const [form, setForm] = useState({ sku: '', name: '', category: '', unit: 'pcs' });
  const [newCategory, setNewCategory] = useState('');

  useEffect(() => {
    async function load() {
      const [p, c] = await Promise.all([api.get('/products'), api.get('/categories')]);
      setProducts(p.data);
      setCategories(c.data);
    }
    load();
  }, [refresh]);

  if (!isCentral) {
    return <p className="muted">Only the administrator and the central store manager can manage products.</p>;
  }

  const show = (text, isError) => setMessage({ text, isError });
  const close = () => setDialog(null);
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const reload = () => setRefresh((n) => n + 1);

  async function addProduct(e) {
    e.preventDefault();
    try {
      await api.post('/products', form);
      show(`Added ${form.name}`, false);
      setForm({ ...form, sku: '', name: '' });
      reload();
    } catch (err) {
      show(err.response?.data?.message || 'Something went wrong', true);
    }
  }

  async function addCategory(e) {
    e.preventDefault();
    try {
      await api.post('/categories', { name: newCategory });
      show(`Added category ${newCategory}`, false);
      setNewCategory('');
      reload();
    } catch (err) {
      show(err.response?.data?.message || 'Something went wrong', true);
    }
  }

  async function saveProduct(values) {
    await api.put(`/products/${dialog.item._id}`, values);
    close();
    show('Product updated', false);
    reload();
  }

  async function renameCategory(name) {
    await api.put(`/categories/${dialog.item._id}`, { name });
    close();
    show('Category renamed', false);
    reload();
  }

  async function removeProduct() {
    try {
      await api.delete(`/products/${dialog.item._id}`);
      show('Product removed', false);
      reload();
    } catch (err) {
      show(err.response?.data?.message || 'Something went wrong', true);
    }
    close();
  }

  const term = search.trim().toLowerCase();
  const shown = products.filter((p) =>
    `${p.name} ${p.sku} ${p.category?.name ?? ''}`.toLowerCase().includes(term));

  return (
    <>
      <h2>Products</h2>

      <form className="inline-form" onSubmit={addProduct}>
        <input name="sku" placeholder="SKU, e.g. STN010" value={form.sku} onChange={change} required />
        <input name="name" placeholder="Product name" value={form.name} onChange={change} required />
        <select name="category" value={form.category} onChange={change} required>
          <option value="">Category</option>
          {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <input name="unit" list="units" placeholder="Unit" value={form.unit} onChange={change} required />
        <button type="submit">Add product</button>
      </form>
      <datalist id="units">{UNITS.map((u) => <option key={u} value={u} />)}</datalist>
      {message.text && <p className={message.isError ? 'error' : 'success'}>{message.text}</p>}

      <input placeholder="Filter this list" value={search} onChange={(e) => setSearch(e.target.value)}
        aria-label="Filter products" style={{ marginBottom: 14, minWidth: 260 }} />

      <table>
        <thead>
          <tr><th>SKU</th><th>Name</th><th>Category</th><th>Unit</th><th></th></tr>
        </thead>
        <tbody>
          {shown.map((p) => (
            <tr key={p._id}>
              <td>{p.sku}</td>
              <td>{p.name}</td>
              <td>{p.category?.name}</td>
              <td>{p.unit}</td>
              <td>
                <button className="small" onClick={() => setDialog({ type: 'edit', item: p })}>Edit</button>{' '}
                <button className="small danger" onClick={() => setDialog({ type: 'remove', item: p })}>Remove</button>
              </td>
            </tr>
          ))}
          {shown.length === 0 && (
            <tr><td colSpan={5} className="muted">No products match.</td></tr>
          )}
        </tbody>
      </table>

      <h3>Categories</h3>
      <form className="inline-form" onSubmit={addCategory}>
        <input placeholder="New category name" value={newCategory}
          onChange={(e) => setNewCategory(e.target.value)} required />
        <button type="submit">Add category</button>
      </form>
      <table>
        <thead><tr><th>Name</th><th>Products</th><th></th></tr></thead>
        <tbody>
          {categories.map((c) => (
            <tr key={c._id}>
              <td>{c.name}</td>
              <td>{products.filter((p) => p.category?._id === c._id).length}</td>
              <td>
                <button className="small" onClick={() => setDialog({ type: 'rename', item: c })}>Rename</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <Modal open={dialog?.type === 'edit'} title={`Edit ${dialog?.item?.name}`} onClose={close}>
        {dialog?.type === 'edit' && (
          <ProductForm product={dialog.item} categories={categories} onSubmit={saveProduct} onCancel={close} />
        )}
      </Modal>

      <Modal open={dialog?.type === 'rename'} title="Rename category" onClose={close}>
        {dialog?.type === 'rename' && (
          <RenameForm category={dialog.item} onSubmit={renameCategory} onCancel={close} />
        )}
      </Modal>

      <ConfirmDialog
        open={dialog?.type === 'remove'}
        title="Remove this product?"
        message={`${dialog?.item?.name} will disappear from the product lists. Its stock history is kept.`}
        confirmLabel="Remove"
        danger
        onConfirm={removeProduct}
        onClose={close}
      />
    </>
  );
}