

import React, { useState, useEffect } from "react";
import "./App.css";

const LOCAL_KEY = "my_notepad_notes_v1";
const LAST_OPEN_KEY = "last_opened_note_id";

function App() {
  const [notes, setNotes] = useState([]);
  const [selectedNote, setSelectedNote] = useState(null);
  const [view, setView] = useState("list");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [deleteTarget, setDeleteTarget] = useState(null); // for modal

  const findNoteById = (list, id) => {
    for (let note of list) {
      if (note.id === id) return note;
      if (note.children) {
        const found = findNoteById(note.children, id);
        if (found) return found;
      }
    }
    return null;
  };

  useEffect(() => {
    const raw = localStorage.getItem(LOCAL_KEY);
    const storedNotes = raw ? JSON.parse(raw) : [];
    setNotes(storedNotes);

    const lastId = localStorage.getItem(LAST_OPEN_KEY);
    if (lastId) {
      const note = findNoteById(storedNotes, Number(lastId));
      if (note) {
        setSelectedNote(note);
        setView("editor");
      }
    }
  }, []);

  useEffect(() => {
    if (selectedNote) {
      localStorage.setItem(LAST_OPEN_KEY, selectedNote.id);
    }
  }, [selectedNote]);

  const addNote = () => {
    const newNote = {
      id: Date.now(),
      title: "",
      content: "",
      date: new Date().toISOString(),
      children: [],
    };

    setNotes(prev => {
      const updated = [newNote, ...prev];
      localStorage.setItem(LOCAL_KEY, JSON.stringify(updated));
      return updated;
    });

    setSelectedNote(newNote);
    setView("editor");
  };

  const addChildNote = (parentId) => {
    const child = {
      id: Date.now(),
      title: "",
      content: "",
      date: new Date().toISOString(),
      children: [],
    };

    const insertChild = (list) =>
      list.map(n =>
        n.id === parentId
          ? { ...n, children: [...(n.children || []), child] }
          : { ...n, children: insertChild(n.children || []) }
      );

    setNotes(prev => {
      const updated = insertChild(prev);
      localStorage.setItem(LOCAL_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const updateNote = (id, field, value) => {
    const updateRecursive = (list) =>
      list.map(n =>
        n.id === id
          ? { ...n, [field]: value, date: new Date().toISOString() }
          : { ...n, children: updateRecursive(n.children || []) }
      );

    setNotes(prev => {
      const updated = updateRecursive(prev);
      localStorage.setItem(LOCAL_KEY, JSON.stringify(updated));
      return updated;
    });

    setSelectedNote(prev => prev ? { ...prev, [field]: value, date: new Date().toISOString() } : null);
  };

  // Confirm delete
  const confirmDelete = (id) => {
    setDeleteTarget(id); // open modal
  };

  const performDelete = () => {
    if (!deleteTarget) return;

    const removeRecursive = (list) =>
      list
        .filter(n => n.id !== deleteTarget)
        .map(n => ({ ...n, children: removeRecursive(n.children || []) }));

    setNotes(prev => {
      const updated = removeRecursive(prev);
      localStorage.setItem(LOCAL_KEY, JSON.stringify(updated));
      return updated;
    });

    if (selectedNote && selectedNote.id === deleteTarget) {
      setSelectedNote(null);
      setView("list");
    }

    setDeleteTarget(null); // close modal
  };

  const cancelDelete = () => setDeleteTarget(null);

  const saveAndBack = () => {
    setSelectedNote(null);
    setView("list");
  };

  const filteredAndSorted = [...notes]
    .filter(n => n.title.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) =>
      sortBy === "title"
        ? a.title.localeCompare(b.title)
        : new Date(b.date) - new Date(a.date)
    );


const renderNotes = (list) =>
    list.map(note => (
      <div key={note.id} className="note-item">
        <div className="note-text" onClick={() => { setSelectedNote(findNoteById(notes, note.id)); setView("editor"); }}>
          <h4>{note.title || "Untitled"}</h4>
          <small>{new Date(note.date).toLocaleString()}</small>
        </div>
        <div className="note-actions">
          <button className="child-btn" onClick={() => addChildNote(note.id)}>＋</button>
          <button className="trash-btn" onClick={() => confirmDelete(note.id)}>🗑</button>
        </div>
        {note.children && note.children.length > 0 && (
          <div className="child-notes">{renderNotes(note.children)}</div>
        )}
      </div>
    ));

  return (
    <div className="app-container">
      {view === "list" && (
        <div className="list-view">
          <h2>My Notes</h2>
          <div className="top-bar">
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="search-input"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="sort-select"
            >
              <option value="date">Sort by Date</option>
              <option value="title">Sort by Title</option>
            </select>
          </div>
          <div className="note-list">
            {filteredAndSorted.length === 0 ? (
              <p className="empty">No notes found.</p>
            ) : (
              renderNotes(filteredAndSorted)
            )}
          </div>
          <button className="add-btn" onClick={addNote}>＋</button>
        </div>
      )}

      {view === "editor" && selectedNote && (
        <div className="editor-view">
          <button className="back-btn" onClick={saveAndBack}>←</button>
          <input
            className="title-input"
            type="text"
            placeholder="Title"
            value={selectedNote.title}
            onChange={(e) => updateNote(selectedNote.id, "title", e.target.value)}
          />
          <textarea
            className="content-input"
            placeholder="Write details..."
            value={selectedNote.content}
            onChange={(e) => updateNote(selectedNote.id, "content", e.target.value)}
          />
          <div className="editor-actions">
            <button className="delete-btn" onClick={() => confirmDelete(selectedNote.id)}>🗑 Delete</button>
            <button className="save-btn" onClick={saveAndBack}>Save</button>
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div className="modal-overlay">
          <div className="modal">
            <p>Are you sure you want to delete this note?</p>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={cancelDelete}>Cancel</button>
              <button className="confirm-btn" onClick={performDelete}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
