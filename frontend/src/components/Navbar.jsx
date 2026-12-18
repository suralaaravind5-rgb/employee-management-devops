import { useLocation } from "react-router-dom";

export default function Navbar() {
  const location = useLocation();

  const titles = {
    "/": "Dashboard",
    "/employees": "Employees",
    "/departments": "Departments"
  };

  return (
    <header className="navbar">
      <div>
        <h2>{titles[location.pathname] || "Employee Management"}</h2>
        <p>Manage your organization in one place</p>
      </div>

      <div className="profile">
        <div className="avatar">A</div>
        <span>Administrator</span>
      </div>
    </header>
  );
}
