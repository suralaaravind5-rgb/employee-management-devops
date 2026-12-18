import { NavLink } from "react-router-dom";

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">E</div>
        <span>EmployeeHub</span>
      </div>

      <p className="menu-label">MAIN MENU</p>

      <nav className="navigation">
        <NavLink to="/" end>Dashboard</NavLink>
        <NavLink to="/employees">Employees</NavLink>
        <NavLink to="/departments">Departments</NavLink>
      </nav>

      <div className="sidebar-footer">
        Employee Management System
        <span>DevOps Project</span>
      </div>
    </aside>
  );
}
