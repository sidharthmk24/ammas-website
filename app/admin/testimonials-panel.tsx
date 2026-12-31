"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { TestimonialCard } from "@/app/components/testimonial-card";
import { validPhoto, type Testimonial, type TestimonialSection } from "@/app/lib/testimonial-content";
import ui from "./admin.module.css";
import s from "./testimonials.module.css";

const endpoint = "/api/admin/testimonials";

export function TestimonialsPanel() {
  const [section, setSection] = useState<TestimonialSection | null>(null);
  const [bundled, setBundled] = useState(false);
  const [title, setTitle] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<Testimonial | null>(null);
  const [position, setPosition] = useState(1);
  const modal = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal, cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setSection(data.section);
        setTitle(data.section.title);
        setBundled(data.storage === "bundled");
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Unable to load testimonials. Refresh the page to try again.");
      });
    return () => controller.abort();
  }, []);

  function edit(item?: Testimonial, index = 0) {
    setError("");
    setNotice("");
    setPosition(index + 1);
    setDraft(item || {
      id: crypto.randomUUID(), image: "", by: "", alt: "", quote: "", published: true, kind: "review",
    });
    modal.current?.showModal();
  }

  async function save(next: TestimonialSection) {
    setBusy(true);
    setNotice("");
    setError("");
    try {
      if (bundled) {
        setSection(next);
        setNotice("Preview updated for this tab. Export the file before leaving.");
      } else {
        const response = await fetch(endpoint, {
          method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next),
        });
        const data = await response.json();
        if (!response.ok) {
          setError(data.error || "Could not save the changes.");
          return;
        }
        setSection(data.section);
        setNotice("Saved. Refresh the homepage to see your changes.");
      }
      modal.current?.close();
    } catch {
      setError("Could not save testimonials. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft || !section) return;
    if (!validPhoto(draft.image.trim()) || !draft.alt.trim() || !draft.quote.trim()) {
      setError("Add an image, a dish name and the review or caption.");
      return;
    }
    const items = section.items.filter((item) => item.id !== draft.id);
    items.splice(position - 1, 0, { ...draft, image: draft.image.trim(), by: draft.by.trim() });
    void save({ ...section, items });
  }

  async function upload(file: File) {
    setError("");
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok || !data.url) {
        setError(data.error || "Could not upload the photo.");
        return;
      }
      setDraft((current) => current && { ...current, image: data.url });
    } catch {
      setError("Upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!section) return <p role="status">{error || "Loading testimonials…"}</p>;
  const items = section.items;
  const existing = items.some((item) => item.id === draft?.id);
  const visible = items.filter((item) => item.published).length;
  const filtered = items.filter((item) =>
    (filter === "all" || (filter === "published" ? item.published : !item.published)) &&
    [item.alt, item.by, item.quote, item.kind].join(" ").toLowerCase().includes(search.toLowerCase().trim())
  );

  return (
    <section className={ui.panelCard}>
      <div className={ui.panelHeader}>
        <div>
          <h2>Testimonials</h2>
          <p className={s.hint}>{visible} published · {items.length - visible} hidden · {items.length} total</p>
        </div>
        <button className={ui.primaryBtn} disabled={busy || items.length >= 200} onClick={() => edit()}>+ Add testimonial</button>
      </div>
      {bundled && (
        <aside className={s.banner}>
          <strong>Deployment preview</strong>
          <p>Connect Firebase to publish edits directly. Until then, edits here last only in this tab. Export and deploy the file as app/content/testimonials.json to update the site.</p>
          <a download="testimonials.json" href={"data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(section, null, 2))}>Export testimonials</a>
        </aside>
      )}
      <form className={s.toolbar} onSubmit={(event) => { event.preventDefault(); void save({ ...section, title: title.trim() }); }}>
        <label>Homepage heading
          <input value={title} maxLength={100} required onChange={(event) => setTitle(event.target.value)} />
        </label>
        <button className={ui.secondaryBtn} disabled={busy || !title.trim() || title.trim() === section.title}>
          {bundled ? "Preview heading" : "Save heading"}
        </button>
      </form>
      <div className={s.toolbar}>
        <input aria-label="Search testimonials" placeholder="Search by dish, review or author" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
        <select aria-label="Visibility" value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="all">All cards</option><option value="published">Published</option><option value="hidden">Hidden</option>
        </select>
      </div>
      {!draft && error && <p role="alert" className={s.error}>{error}</p>}
      {notice && <p role="status" className={s.notice}>{notice}</p>}
      <div className={s.gallery}>
        {!filtered.length && <p>No testimonials to show.</p>}
        {filtered.map((item) => (
          <div className={s.entry} key={item.id}>
            <div className={s.row}>
              <span>#{items.indexOf(item) + 1} · {item.kind}</span>
              <strong>{item.published ? "Published" : "Hidden"}</strong>
            </div>
            <TestimonialCard item={item} />
            <div className={s.actions}>
              <button disabled={busy} className={ui.secondaryBtn} onClick={() => edit(item, items.indexOf(item))}>Edit</button>
              <button disabled={busy} className={ui.secondaryBtn} onClick={() => void save({
                ...section, items: items.map((t) => t.id === item.id ? { ...t, published: !t.published } : t),
              })}>{item.published ? "Hide" : "Show"}</button>
            </div>
          </div>
        ))}
      </div>
      <dialog className={s.modal} ref={modal} onClose={() => setDraft(null)} onCancel={(event) => { if (busy) event.preventDefault(); }}>
        {draft && <form onSubmit={submit}>
          <div className={ui.panelHeader}>
            <h2>{existing ? "Edit testimonial" : "Add testimonial"}</h2>
            <button type="button" disabled={busy} className={ui.secondaryBtn} onClick={() => modal.current?.close()}>Close</button>
          </div>
          <div className={s.editor}>
            <div className={s.fields}>
              <label>Dish or image description<input required maxLength={120} value={draft.alt} onChange={(e) => setDraft({ ...draft, alt: e.target.value })} /></label>
              <label>Photo URL or site path<input required maxLength={1024} value={draft.image} onChange={(e) => setDraft({ ...draft, image: e.target.value })} /></label>
              {!bundled && <label>Upload a photo · up to 5 MB
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void upload(file);
                }} />
              </label>}
              <div className={s.row}>
                <label>Type<select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as Testimonial["kind"] })}>
                  <option value="review">Review</option><option value="reaction">Reaction</option><option value="caption">Caption</option>
                </select></label>
                <label>Position<input required type="number" min={1} max={items.length + (existing ? 0 : 1)} value={position || ""} onChange={(e) => setPosition(Number(e.target.value))} /></label>
              </div>
              <label>Review or caption<textarea rows={3} required maxLength={220} value={draft.quote} onChange={(e) => setDraft({ ...draft, quote: e.target.value })} /></label>
              <label>Author or credit (optional)<input maxLength={60} value={draft.by} placeholder="From a home kitchen" onChange={(e) => setDraft({ ...draft, by: e.target.value })} /></label>
              <label><input type="checkbox" checked={draft.published} onChange={(e) => setDraft({ ...draft, published: e.target.checked })} /> Show on homepage</label>
            </div>
            <div className={s.preview}>
              {validPhoto(draft.image) ? <TestimonialCard item={draft} /> : <p>Add a photo to preview this card.</p>}
            </div>
          </div>
          {error && <p role="alert" className={s.error}>{error}</p>}
          <div className={s.bottom}>
            {existing && <button type="button" disabled={busy} className={s.remove} onClick={() => {
              if (confirm("Remove this testimonial from the CMS and homepage?")) {
                void save({ ...section, items: items.filter((t) => t.id !== draft.id) });
              }
            }}>Delete</button>}
            <button className={ui.primaryBtn} disabled={busy}>{busy ? "Please wait…" : bundled ? "Update preview" : "Save testimonial"}</button>
          </div>
        </form>}
      </dialog>
    </section>
  );
}
