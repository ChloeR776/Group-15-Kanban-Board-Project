# Group 15 Team Project

## Requirements ##

### Functional Requirements: ###

##### Task Management: #####

FR1: The system must allow users to create a new task.  (MVP) 

FR2: The system must allow users to edit an existing task. (MVP) 

FR3: The system must allow users to delete a task. (MVP)  

FR4: The system must display tasks on a Kanban board. (MVP)  

FR5: The system must allow users to assign and reassign each task to a team member.

FR6: The system must sync task changes to the Kanban board for all users on the same board when a task is created,edited or deleted without refreshing.

FR7: The system must prevent a task from being saved and show an error message when its description or context contains a potential secret

##### AI Management: #####

FR8: When editing a task, the system must have a Context text field. (MVP)  

FR9: The system must have a ‘Copy context’ button on each task card allowing users to copy a task’s context to their clipboard.

FR10: The Context section must allow users to optionally select the AI tool used (Claude, ChatGPT, Cursor, Lovable, Replit, Other). 

FR11: The system must pre-fill a new task’s context text field with a template containing the headings ‘Background’, ‘Constraints’, ‘Tried so far’, ‘Outcome’ and ‘Pick up’ 

##### Account Management: #####

FR12: The system must allow users to sign in. (MVP) 

FR13: The system must have 2 Factor Authentication as an option to secure a user's account.

##### Team Management: #####

FR14: Users can join a project by using a link sent to them by someone already on the board. (MVP) 

FR15: An email system can be used to send the project link to users to add them to the board.

FR16: Users can be assigned a role of either owner, administrator, developer or guest to determine whether they can change details such as the board name and can send out a link to join the board to other users. 

FR17: The system must allow users to add or delete team members and edit team roles if an admin or owner. 

##### Deliverable Anchor Board: #####

FR18: The system must display four deliverable cards (Presentation, Demo, Report, Documentation) above the Kanban board. 

FR19: The system must allow users to input and save URLs for each deliverable card. 

FR20: The system must visually indicate the status of a deliverable card depending on if a link is present.  

##### Ease of Use: #####

FR21: The system must differentiate task cards based on whether they are tagged  ‘feature’ or ‘bug’ with a designated colour and icon.  

FR22: Each task card must display the task assignee's initials in an avatar next to their name. 

FR23: The system must save and display a timestamp next to the context field whenever the context or AI tool changes. 

FR24: The system must allow users to move a task within or between columns by dragging the card or by selecting from a dropdown menu.  

FR25: The system must show a toast message after an action is taken. 

FR26: The system must allow users to filter the board by task owner and type  

FR27: The system must allow users to sort tasks by due date, date added or a by custom order.  

FR28: The system must allow users to collapse and expand the ‘Done’ column.

FR29: Task cards must indicate their due state (overdue, due today, upcoming or done) through colours.

FR30: The board must have a dark mode for users who find it more comfortable to look at.

##### Board Management: #####
FR31: The system must allow users to create a new board.  (MVP) 

FR32: The system must allow users to edit an existing board. (MVP) 

FR33: The system must allow users to delete a board. (MVP)

### Non-Functional Requirements ###

#### Accessibility ####

NFR1: The interface will target WCAG 2.2 level AA complience.

NFR2: The interface will not use colour as the sole distinguisher, offering a symbol and/or text alternitive.

NFR3: The interface will allow all actions to be performed while navigating with keyboard only.

NFR4: The interface will be fully compatible with screen readers.

#### Compatability ####

NFR5: The application will be compatible with Chome, Edge and Firefox.

#### Security ####

NFR6: The system will salt and adaptively hash passwords.

NFR7: The system will not store passwords in plaintext or include them in any logs.

NFR8: The system will limit access to board and task data to users who are members of the board.

NFR9: The system will not execute HTML or scrips when rendering user entered Markdown.

#### Performance ####

NFR10: The system will load and respond to actions within 1 second on boards up to 100 cards.

### Data Requirements ###

- User name
- User email
- Hashed password

- Board name
- Board members
- Deliverable links

- Task name
- Task description
- Task creation date
- Task due date
- Task context
- Assigned board
- AI Tool Used
- Label
- Task assignee

---
# Signpost to Resources

Onboarding: Check Learning Resources in Wiki

Tech Stack & Justification: Check Tech Stack in Wiki

Architecture: Check Architecture in Wiki

Design Patterns: Check Design Patterns & Paradigms in Wiki

Example Application: Check Example Application in Wiki

Testing: Check Testing & CI/CD in Wiki

---

## Running Locally

You will need Docker Desktop, Java 21 and Node.js installed.

1. Start the database and mail server from the project folder:

   ```
   docker compose up -d
   ```

   This runs MariaDB on port 3306 and Mailpit on port 1025. Emails the app sends, such as board invites, are caught by Mailpit instead of being delivered, and can be read at http://localhost:8025.

2. Start the backend from the `backend` folder:

   ```
   ./gradlew quarkusDev
   ```

   The database tables are created automatically on first start. The backend runs on http://localhost:8080.

3. Start the frontend from the `frontend` folder:

   ```
   npm install
   npm run dev
   ```

   Open http://localhost:5173 and create an account to get started.

To run the tests, keep Docker running and use `./gradlew test` in `backend` and `npx vitest run` in `frontend`. The backend tests use a separate `kanban_test` database, which Docker sets up for you.

To stop the database and mail server, run `docker compose down`. Your data is kept for next time. To wipe it and start fresh, run `docker compose down -v`.

---
## Test Accounts

Use these accounts to log in when running the app locally:

| Role      | Email                  | Password  |
|-----------|------------------------|-----------|
| Owner     | testEmail@test.com     | Test      |
| Admin     | testAdmin@test.com     | Admin     |
| Developer | testDeveloper@test.com | Developer |
| Guest     | testUser@test.com      | Guest     |
---

## Assumptions Made

Firstly we assumed that users would need access to multiple Kanban boards as they may be on multiple projects. This meant we had to implement a system so that users could be a part of multiple boards.

We also assumed that users roles may change on boards or they may stop working on a board so we made sure to include the ability to have your role changed by an admin or owner as well as being able to leave the board.

Another thing we assumed was that some of these boards may be confidential. That is why we made sure only existing members of the board with an admin or owner role can invite users to a board. Also the 2FA implementation helps keep boards safe as its harder for accounts to be compromised when its turned on.

