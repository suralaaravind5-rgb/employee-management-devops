import { useEffect, useState } from "react";
import { employeeApi, departmentApi } from "../services/api";

export default function Dashboard() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      employeeApi.getAll(),
      departmentApi.getAll()
    ])
      .then(([employeeResponse, departmentResponse]) => {
        setEmployees(Array.isArray(employeeResponse.data) ? employeeResponse.data : []);
        setDepartments(Array.isArray(departmentResponse.data) ? departmentResponse.data : []);
      })
      .catch(() => setError("Unable to load dashboard data. Check API Gateway connectivity."));
  }, []);

  return (
    <section>
      <div className="welcome">
        <h1>Welcome to EmployeeHub</h1>
        <p>Your organization overview at a glance.</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <span>Total Employees</span>
          <strong>{employees.length}</strong>
          <small>Registered employees</small>
        </div>

        <div className="stat-card">
          <span>Total Departments</span>
          <strong>{departments.length}</strong>
          <small>Organization departments</small>
        </div>

        <div className="stat-card">
          <span>Application</span>
          <strong className="online">Active</strong>
          <small>Frontend dashboard</small>
        </div>
      </div>
    </section>
  );
}
