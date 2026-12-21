# StageSense – College Fest Layout Planner

A beginner-friendly college fest ground planner made with HTML, CSS, JavaScript, Node.js, Express, Prisma and SQLite.

## What you can do
- Enter the event name, expected guests and ground dimensions.
- Upload a venue photo as a visual reference.
- Select college-fest requirements such as stage, VIP seating, stalls, barricades, fencing, speakers, lights, green room, entry and first-aid desk.
- Generate a starter 2D layout.
- Add more elements from the layout tools.
- Drag elements around the floor plan.
- Select an element and rotate it left or right by 15 degrees.
- Make a selected element wider or narrower and taller or shorter using the sliders.
- Reset an element to its original size or remove it.
- Check basic object overlaps.
- Save, reopen and delete layouts using a local SQLite database.
- Print the layout or save it as PDF from the browser.

## Run on Mac
1. Extract the ZIP and open the `stagesense` folder in VS Code.
2. Open **Terminal → New Terminal**.
3. Run these commands one by one:

```bash
npm install
cp .env.example .env
npx prisma generate
npx prisma db push
npm start
```

4. Open `http://localhost:3000` in your browser.

## Run on Windows PowerShell

```powershell
npm install
Copy-Item .env.example .env
npx prisma generate
npx prisma db push
npm start
```

Then open `http://localhost:3000`.

## Project files

```text
stagesense/
├── prisma/
│   └── schema.prisma
├── public/
│   ├── uploads/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── .env.example
├── .gitignore
├── package.json
├── server.js
└── README.md
```

## Notes
- The design uses a simple charcoal, warm grey and muted beige palette. No external font download is needed.
- Rotation and resizing are available after selecting an item on the floor plan.
- Uploaded photos are visual references only. This version does not automatically detect exact ground measurements from a photo.
- The generated layout is a starting arrangement, not an AI-optimized or certified plan.
- Overlap checking is a basic visual helper. It does not certify crowd management, emergency exits, fire safety or structural safety. Have final plans checked by the venue and qualified professionals.
- PDF export opens the browser print dialog. Choose **Save as PDF**.
