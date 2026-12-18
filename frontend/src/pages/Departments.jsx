import { useEffect, useState } from "react";
import { departmentApi } from "../services/api";

export default function Departments() {
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({ name: "", description: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadDepartments = async () => {
    setLoading(true);
    try {
      const response = await departmentApi.getAll();
      setDepartments(Array.isArray(response.data) ? response.data : []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to retrieve departments from the API Gateway.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);

    try {
      await departmentApi.create({
        name: form.name.trim(),
        description: form.description.trim()
      });

      setForm({ name: "", description: "" });
      await loadDepartments();
    } catch (err) {
      setError(err.response?.data?.detail || err.response?.data?.message || "Unable to create department. The department name may already exist.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section>
      <div className="welcome">
        <h1>Department Management</h1>
        <p>Manage your organization departments.</p>
      </div>

      <form className="employee-form" onSubmit={handleSubmit}>
        <h3>Add Department</h3>

        <input
          placeholder="Department name"
          value={form.name}
          onChange={e => setForm({ ...form, name: e.target.value })}
          required
        />

        <input
          placeholder="Department description (optional)"
          value={form.description}
          onChange={e => setForm({ ...form, description: e.target.value })}
        />

        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Add Department"}
        </button>
      </form>

      {error && <div className="error">{error}</div>}

      <div className="table-card">
        <h3>Department Directory</h3>

        {loading ? <p>Loading departments...</p> : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Department Name</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                {departments.map(department => (
                  <tr key={department.id}>
                    <td>{department.id}</td>
                    <td>{department.name}</td>
                    <td>{department.description || "-"}</td>
                  </tr>
                ))}

                {departments.length === 0 && (
                  <tr><td colSpan="3">No departments found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
