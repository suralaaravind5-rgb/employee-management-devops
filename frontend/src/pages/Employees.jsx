import { useEffect, useState } from "react";
import { employeeApi, departmentApi } from "../services/api";

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const emptyForm = {
    firstName: "",
    lastName: "",
    email: "",
    departmentId: "",
    salary: ""
  };

  const [form, setForm] = useState(emptyForm);

  const loadData = async () => {
    setLoading(true);
    try {
      const [employeeResponse, departmentResponse] = await Promise.all([
        employeeApi.getAll(),
        departmentApi.getAll()
      ]);

      setEmployees(Array.isArray(employeeResponse.data) ? employeeResponse.data : []);
      setDepartments(Array.isArray(departmentResponse.data) ? departmentResponse.data : []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load employees or departments. Check API Gateway connectivity.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);

    try {
      const employeeData = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        departmentId: Number(form.departmentId),
        salary: form.salary === "" ? null : Number(form.salary)
      };

      await employeeApi.create(employeeData);
      setForm(emptyForm);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || err.response?.data?.message || "Unable to create employee. Check the department, email and other required fields.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this employee?")) return;

    try {
      await employeeApi.delete(id);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to delete employee.");
    }
  };

  const getDepartmentName = (departmentId) => {
    const department = departments.find(
      item => Number(item.id) === Number(departmentId)
    );
    return department ? department.name : `Department ${departmentId}`;
  };

  return (
    <section>
      <div className="welcome">
        <h1>Employee Management</h1>
        <p>View and manage your employees.</p>
      </div>

      <form className="employee-form" onSubmit={handleSubmit}>
        <h3>Add Employee</h3>

        <input
          placeholder="First name"
          value={form.firstName}
          onChange={e => setForm({ ...form, firstName: e.target.value })}
          required
        />

        <input
          placeholder="Last name"
          value={form.lastName}
          onChange={e => setForm({ ...form, lastName: e.target.value })}
          required
        />

        <input
          type="email"
          placeholder="Email address"
          value={form.email}
          onChange={e => setForm({ ...form, email: e.target.value })}
          required
        />

        <select
          value={form.departmentId}
          onChange={e => setForm({ ...form, departmentId: e.target.value })}
          required
        >
          <option value="">Select department</option>
          {departments.map(department => (
            <option key={department.id} value={department.id}>
              {department.name} (ID: {department.id})
            </option>
          ))}
        </select>

        <input
          type="number"
          min="0.01"
          step="0.01"
          placeholder="Salary (optional)"
          value={form.salary}
          onChange={e => setForm({ ...form, salary: e.target.value })}
        />

        <button type="submit" disabled={saving || departments.length === 0}>
          {saving ? "Saving..." : "Add Employee"}
        </button>

        {departments.length === 0 && (
          <p className="form-hint">Create a department before adding employees.</p>
        )}
      </form>

      {error && <div className="error">{error}</div>}

      <div className="table-card">
        <h3>Employee Directory</h3>

        {loading ? <p>Loading employees...</p> : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Department</th>
                  <th>Salary</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {employees.map(employee => (
                  <tr key={employee.id}>
                    <td>{employee.id}</td>
                    <td>{employee.firstName} {employee.lastName}</td>
                    <td>{employee.email}</td>
                    <td>{getDepartmentName(employee.departmentId)}</td>
                    <td>{employee.salary == null ? "-" : employee.salary}</td>
                    <td>
                      <button
                        type="button"
                        className="delete-button"
                        onClick={() => handleDelete(employee.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}

                {employees.length === 0 && (
                  <tr><td colSpan="6">No employees found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
