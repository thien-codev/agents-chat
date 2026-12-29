# Design note

## Findings on the old design
1. Should fix: agents were a letter on a colored square. product-owner and product-docs-writer both read "P".
2. Should fix: handoffs were small gray text ("to security-reviewer"), easy to miss.
3. Should fix: at 1440 px the task list hid behind a toggle beside empty space.
4. Should fix: with members loaded, setup showed two red main buttons.
5. Nit: member descriptions were cut to one line.
6. Nit: the phone menu had no close button.

No blockers.

## Idea
Every agent is a drawn character with its own head shape, color and work mark, and setup shows them as a team photo with empty seats. In the chat, a cord runs from each speaker to the member who takes over.

## Sizes
- 360: photo strip on top, one column, menu drawer, dialogs as bottom sheets, open tasks in a bar.
- 768: photo beside the title, two member columns, model and role in the header.
- 1024: member list always visible, tall photo panel in setup.
- 1440: tasks get their own column from 1200 px.

## For the engineer
Up to ten members share no color or shape; twenty are still all different. Work marks are guessed from English role names; unknown names get a speech bubble. Prompts, storage and the run loop are unchanged.
