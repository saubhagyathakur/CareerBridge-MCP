import { useEffect, useState } from "react";
import api from "../services/api";

export default function Profile() {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await api.get("/profile");
        setName(res.data.name || "");
        setLocation(res.data.location || "");
        setPhone(res.data.phone || "");
        setBio(res.data.bio || "");
        setSkillsText((res.data.skills || []).join(", "));
      } catch {
        setStatus("Could not load profile.");
      }
    }
    load();
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setStatus("");
    try {
      const skills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      await api.put("/profile", { name, location, phone, bio, skills });
      setStatus("Profile updated successfully.");
    } catch (err) {
      setStatus(err.response?.data?.message || "Failed to update profile.");
    }
  }

  return (
    <main className="page">
      <h1>My Profile</h1>
      <form onSubmit={handleSave} className="card form-card">
        <label>
          Full Name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        <label>
          Location
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Bengaluru, Remote"
          />
        </label>
        <label>
          Phone
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Optional contact number"
          />
        </label>
        <label>
          Skills (comma-separated)
          <input
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            placeholder="React, Node.js, MongoDB, TypeScript"
          />
        </label>
        <label>
          Bio
          <textarea
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Summarize your background and career goals"
          />
        </label>
        {status && <p className="muted">{status}</p>}
        <button type="submit">Save Profile</button>
      </form>
    </main>
  );
}
