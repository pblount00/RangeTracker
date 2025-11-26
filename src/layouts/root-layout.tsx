import { Outlet } from "react-router-dom";
import Nav from "../components/nav";


export default function RootLayout() {
  return (
    <div className="min-h-screen flex flex-col">
      <Nav />
      <main className="container mx-auto p-4 flex-1">
        <Outlet />
      </main>
      <footer className="p-4 text-center opacity-60">© {new Date().getFullYear()}</footer>
    </div>
  );
}
