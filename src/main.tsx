import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import RootLayout from "./layouts/root-layout";
import Users from "./routes/users";
import UserDetail from "./routes/users/$userId";

import { AuthProvider } from "./auth/auth-context";
import App from "./App";
import Login from "./routes/login";
import Forbidden from "./routes/forbidden";
import "./index.css";
import SquadScoringApp from "./components/scoring";
import ScorecardCapture from "./components/scoring/scanscorecard";
import RequireAuth, { RequireRole } from "./auth/guards";
import Signup from "./routes/signup";
import Onboarding from "./components/onboarding/onboarding";
import CreateTournament from "./components/tournamentEditor/createTournament";
import EditTournament from "./components/tournamentEditor/editTournament";
import TournamentsList from "./components/tournaments/tournamentsList";
import TournamentEntrants from "./components/tournamentEditor/tournamentEntrants";
import MyScore from "./components/scoring/myScores";
import OverviewPane from "./components/tournaments/overviewPane";
import TournamentContainer, { SchedulePane } from "./components/tournaments/tournamentContainer";
import TournamentStandings from "./components/tournaments/tournamentStandings";
import { rootGuardLoader } from "./routes/routerGuards";
import SquadsPane from "./components/squads/squadsPane";

const router = createBrowserRouter([
  {
    element: <RootLayout />,
    loader: rootGuardLoader,
    shouldRevalidate: () => true,
    children: [
      { index: true, element: <App /> },
      { path: "scanscorecard", element: <ScorecardCapture /> },
      { path: "tournaments", element: <TournamentsList /> },

      // Container with nested panes
      {
        path: "tournaments/:id",
        element: <TournamentContainer />,
        children: [
          { index: true, element: <OverviewPane /> },
          { path: "squads", element: <SquadsPane /> },
          { path: "schedule", element: <SchedulePane /> },
          { path: "standings", element: <TournamentStandings /> },

          // Keep auth-protected children if needed
          {
            element: <RequireAuth />,
            children: [
              // no need for profileLoader here anymore
              { path: "score", element: <MyScore /> },
              { path: "entrants", element: <TournamentEntrants /> },
              { path: "edit", element: <EditTournament /> },
            ],
          },
        ],
      },

      // Must be signed in (global protected routes)
      {
        element: <RequireAuth />,
        children: [
          { path: "onboarding", element: <Onboarding /> },
          { path: "scoring", element: <SquadScoringApp /> },
          {
            path: "users",
            children: [
              { index: true, element: <Users /> },
              { path: ":userId", element: <UserDetail /> },
            ],
          },
          { path: "tournaments/new", element: <CreateTournament /> },
          {
            element: <RequireRole roles={["admin"]} />,
            children: [{ path: "admin", element: <div>Admin dashboard</div> }],
          },
        ],
      },

      { path: "login", element: <Login /> },
      { path: "signup", element: <Signup /> },
      { path: "forbidden", element: <Forbidden /> },
      { path: "*", element: <div>Not Found</div> },
    ],
  },
]);


ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </React.StrictMode>
);
