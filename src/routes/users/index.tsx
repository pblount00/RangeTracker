import { Outlet, Link } from "react-router-dom";

const fake = [
  { id: "1", name: "Ada Lovelace" },
  { id: "2", name: "Alan Turing" },
];

export default function Users() {
  return (
    <div className="grid md:grid-cols-2 gap-6">
      <ul className="space-y-2">
        {fake.map(u => (
          <li key={u.id}>
            <Link to={u.id} className="underline">{u.name}</Link>
          </li>
        ))}
      </ul>
      <div className="border-l md:pl-6">
        <Outlet />
      </div>
    </div>
  );
}
