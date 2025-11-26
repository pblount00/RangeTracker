# RangeTracker – Shooting Practice App

RangeTracker is a full-stack shooting practice app that helps users track tournament performance, and tournament management.  
It’s built on Firebase / Google Cloud with modern web tech, authentication, and a serverless email workflow.

> This repository is a clean, portfolio-safe version of a production app.  
> All configuration values and any user data are demo-only or synthetic.

---

## Features

- **User authentication** with Firebase Authentication (email/password or provider-based)
- **Shooting sessions & drills**
  - Create tournament
  - Record scores
  - View averall standings
- **Serverless backend**
  - Cloud Firestore for app data
  - Cloud Storage for optional media (e.g., target photos)
- **Registration email workflow**
  - Cloud Function triggered on `onDocumentCreated` in Firestore
  - Sends a welcome / registration email to new users

---

## Screenshots

![Tournament Overview](docs/tournamentoverview.png)
![Tournament Editor](docs/tournamenteditor.png)
![Score Entry](docs/scoreentry.png)
![Tournament Standings](docs/sportingclaystandings.png)
![Scorecard View](docs/scorecardview.png)

---

## Architecture

RangeTracker uses a client-heavy architecture with Firebase and a single Cloud Function for email notifications.

```mermaid
flowchart LR
  subgraph Client
    UI[Web App (Shooting Tracker)]
  end

  subgraph Firebase_GCP[Firebase / GCP]
    Auth[(Firebase Authentication)]
    Firestore[(Cloud Firestore)]
    Storage[(Cloud Storage)]
    CF[Cloud Function\nsendRegistrationEmail]
  end

  Email[Email Provider\n(e.g. SendGrid / Gmail API)]

  UI --> Auth
  UI --> Firestore
  UI --> Storage

  Firestore -->|onDocumentCreated (users collection)| CF
  CF -->|Registration email| Email


