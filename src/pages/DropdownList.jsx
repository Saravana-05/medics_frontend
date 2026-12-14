import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getDropdowns, removeDropdown, saveDropdown } from "../services/clinicalWorkspace";

export default function DropdownList() {
  const [data, setData] = useState(null);
  const [category, setCategory] = useState("");
  const [editing, setEditing] = useState(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getDropdowns(controller.signal).then(setData).catch(failure => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, []);

  const fixed = Object.hasOwn(data?.fixed ?? {}, category);
  const items = fixed
    ? data.fixed[category].map(value => ({ id: value, value }))
    : data?.items.filter(item => item.category === category) ?? [];

  async function mutate(action) {
    setBusy(true);
    setError("");
    try {
      await action();
      setData(await getDropdowns());
      setEditing(null);
      setValue("");
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto min-w-0 max-w-4xl space-y-4 p-4 sm:p-8">
      <Link className="text-blue-700 underline" to="/main-menu-2">Main Menu</Link>
      <h1 className="text-2xl font-semibold">Drop-down List</h1>
      {error && <p role="alert" className="break-words text-red-700">{error}</p>}
      {!data && !error && <p role="status">Loading options…</p>}
      {data && <>
        <label className="block">Category
          <select className="mt-1 block w-full rounded border p-2" value={category} disabled={busy}
            onChange={event => { setCategory(event.target.value); setEditing(null); setValue(""); }}>
            <option value="">Select a category</option>
            <optgroup label="User-managed">
              {data.categories.map(key => <option key={key} value={key}>{key.replaceAll("_", " ")}</option>)}
            </optgroup>
            <optgroup label="System (read-only)">
              {Object.keys(data.fixed).map(key => <option key={key} value={key}>{key.replaceAll("_", " ")}</option>)}
            </optgroup>
          </select>
        </label>
        {category && !fixed && (
          <form className="flex flex-col gap-2 sm:flex-row sm:items-end" onSubmit={event => {
            event.preventDefault();
            mutate(() => saveDropdown({ category, value }, editing));
          }}>
            <label className="min-w-0 flex-1">Option
              <input className="mt-1 block w-full rounded border p-2" value={value} required maxLength={240}
                disabled={busy} onChange={event => setValue(event.target.value)} />
            </label>
            <button className="min-h-11 rounded bg-blue-700 px-4 text-white disabled:opacity-50" disabled={busy || !value.trim()}>
              {editing ? "Save" : "Add"}
            </button>
            {editing && <button type="button" className="min-h-11 px-4" disabled={busy}
              onClick={() => { setEditing(null); setValue(""); }}>Cancel</button>}
          </form>
        )}
        {category && <div className="w-full overflow-x-auto rounded border">
          <table className="w-full text-left">
            <thead><tr><th className="p-3">Option</th>{!fixed && <th className="p-3">Actions</th>}</tr></thead>
            <tbody>
              {items.map(item => <tr key={item.id} className="border-t">
                <td className="break-all p-3">{item.value}</td>
                {!fixed && <td className="p-2">
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={busy} className="min-h-11 rounded border px-3"
                      onClick={() => { setEditing(item.id); setValue(item.value); }}>Edit</button>
                    <button type="button" disabled={busy} className="min-h-11 rounded border px-3 text-red-700"
                      onClick={() => { if (window.confirm("Delete this option? Existing records keep their value.")) mutate(() => removeDropdown(item.id)); }}>Delete</button>
                  </div>
                </td>}
              </tr>)}
              {!items.length && <tr><td className="p-3" colSpan={fixed ? 1 : 2}>No options in this category.</td></tr>}
            </tbody>
          </table>
        </div>}
      </>}
    </main>
  );
}
