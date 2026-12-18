JLPT STUDY: SETTING UP ON ANOTHER LAPTOP
========================================

What you need: a Mac (Apple silicon recommended) or a Windows 10/11 PC,
an internet connection for the one-time install, and about 3 GB of free space.


1. BRING YOUR PROGRESS (on the OLD laptop)
------------------------------------------
Progress is stored in the browser, so it doesn't travel inside this folder.
  - Open the app > Settings (gear) > Backup > "Export both profiles".
  - Keep the downloaded file (jlpt-study-all-profiles-....json) with this folder.


2. COPY THE FOLDER
------------------
Unzip JLPT-Study.zip somewhere with a short path, for example
Documents/JLPT-Study (very deeply nested folders can break the English voice).


3. INSTALL THE VOICES (once, 5-15 minutes, about 2 GB download)
---------------------------------------------------------------
Mac:      double-click "Install (Mac).command"
          If macOS blocks it ("cannot be opened", "unidentified developer",
          or "not opened"), use Terminal instead (Applications > Utilities):
            1. Type  cd  and a space, drag the JLPT-Study folder into the
               Terminal window, press Return.
            2. Run:  xattr -dr com.apple.quarantine .
               (this tells macOS you trust the files in this folder)
            3. Run:  bash "Install (Mac).command"
          After step 2, the Start file can be double-clicked normally.
          Alternative: System Settings > Privacy & Security > scroll down >
          "Open Anyway" next to the blocked file.
Windows:  double-click "Install (Windows).bat"
          (if SmartScreen warns you: More info > Run anyway)

The installer gets uv (a Python installer), Python 3.12, the Kokoro voice
model and a Japanese dictionary. Nothing is installed system-wide except uv.


4. START STUDYING
-----------------
Mac:      double-click "Start JLPT Study.command"
Windows:  double-click "Start JLPT Study.bat"
Your browser opens http://localhost:8765/ after a few seconds.
Keep the black window open while you study. Close it when you finish.


5. RESTORE YOUR PROGRESS (on the NEW laptop)
--------------------------------------------
Pick any profile > Settings > Backup > "Import backup" > choose the
jlpt-study-all-profiles file. Hari and Akhila are both restored.


IF THE INSTALL DOESN'T WORK
---------------------------
Open index.html directly in Chrome, Edge or Safari. Everything works,
including your progress, using the laptop's built-in voices instead of
Kokoro (phrases that are already saved in the audio folder still play in
Kokoro's voice). Note: progress saved this way is separate from the
http://localhost:8765 version, so stick to one way of opening the app.

Older Intel Macs may not be able to install the voice engine. Use the
index.html route above on those.


WHAT'S IN THE FOLDER
--------------------
index.html, src/        the app
audio/                  saved voice clips (they play without the voice server)
tts/                    the Kokoro voice server and its install list
Install / Start files   the scripts above
