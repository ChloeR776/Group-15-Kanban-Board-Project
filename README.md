# Group 15 Team Project

## Requirements ##

### Functional Requirements: ###

##### Task Management: #####

The system must allow users to create a new task.  (MVP) 

The system must allow users to edit an existing task. (MVP) 

The system must allow users to delete a task. (MVP)  

The system must display tasks on a Kanban board. (MVP)  

The system must allow users to assign and reassign each task to a team member.

The system must sync task changes to the Kanban board for all users on the same board when a task is created,edited or deleted without refreshing.

The system must prevent a task from being saved and show an error message when its description or context contains a potential secret

##### AI Management: #####

When editing a task, the system must have a Context text field. (MVP)  

The system must have a ‘Copy context’ button on each task card allowing users to copy a task’s details to their clipboard. (MVP) 

The Context section must allow users to optionally select the AI tool used (Claude, ChatGPT, Cursor, Lovable, Replit, Other). 

The system must pre-fill a new task’s context text field with a template containing the headings ‘Background’, ‘Constraints’, ‘Tried so far’, ‘Outcome’ and ‘Pick up’ 

##### Account Management: #####

The system must allow users to sign in. (MVP) 

##### Team Management: #####

Users can join a project by using a link sent to them by someone already on the board. (MVP) 

Users can be assigned a role of either administrator, developer or guest to determine whether they can change details such as the board name and can send out a link to join the board to other users. 

The system must allow users to add, edit or delete team members. 

##### Deliverable Anchor Board: #####

The system must display four deliverable cards (Presentation, Demo, Report, Documentation) above the Kanban board. 

The system must allow users to input and save URLs for each deliverable card. 

The system must visually indicate the status of a deliverable card depending on if a link is present.  

##### Ease of Use: #####

The system must differentiate task cards based on whether they are tagged  ‘feature’ or ‘bug’ with a designated colour and icon.  

Each task card must display the task assignee's initials in an avatar next to their name. 

Task cards must indicate their due state (overdue, due today, upcoming or done) through colours. 

The system must save and display a timestamp next to the context field whenever the context or AI tool changes. 

The system must allow users to preview the Context as formatted Markdown. 

The system must allow users to move a task within or between columns by dragging the card or by selecting from a dropdown menu.  

The system must show a toast message after an action is taken. 

The system must allow users to filter the board by task owner and type  

The system must allow users to sort tasks by due date, date added or a by custom order.  

The system must allow users to collapse and expand the ‘Done’ column. 

### Non-Functional Requirements ###

#### Accessibility ####

The interface will target WCAG 2.2 level AA complience.

The interface will not use colour as the sole distinguisher, offering a symbol and/or text alternitive.

The interface will allow all actions to be performed while navigating with keyboard only.

The interface will be fully compatible with screen readers.

#### Compatability ####

The application will be compatible with Chome, Edge and Firefox.

#### Security ####

The system will salt and adaptively hash passwords.

The system will not store passwords in plaintext or include them in any logs.

The system will limit access to board and task data to users who are members of the board.

The system will not execute HTML or scrips when rendering user entered Markdown.

#### Performance ####

The system will load and respond to actions within 1 second on boards up to 100 cards.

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

### Idea Dump
 - Microsoft auth integration
 - Email updates - settings to disable
 - Invite link via email
 - ? Customisable columns
 - ? Customiaable labels/tags
 - ? Paid tiers & payment processing (paypal/visa dev account)
