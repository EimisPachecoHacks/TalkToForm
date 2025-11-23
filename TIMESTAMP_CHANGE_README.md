# Timestamp Modification Scripts

This directory contains scripts to change the creation and modification dates for all files and folders in the Prompt2Form project.

## Target Dates

- **Creation Date:** November 22, 2025 00:00:00
- **Modification Date:** November 23, 2025 00:00:00

## Available Scripts

### 1. Bash Script (macOS) - **RECOMMENDED**

**File:** `change_timestamps.sh`

**Platform:** macOS only

**Features:**
- Changes both creation and modification dates
- Colored output for better readability
- Progress tracking
- Excludes common directories (node_modules, .git, etc.)

**Prerequisites:**
- Xcode Command Line Tools (for SetFile command)
  ```bash
  xcode-select --install
  ```

**Usage:**
```bash
cd "/Users/eimis/Documents/HACKTHONS-2025/IBM HACKTHON /Prompt2Form-main"
./change_timestamps.sh
```

### 2. Python Script (Cross-platform)

**File:** `change_timestamps.py`

**Platform:** macOS, Windows, Linux

**Features:**
- Cross-platform support
- Automatic platform detection
- Progress tracking
- Excludes common directories

**Prerequisites:**
- Python 3.6+
- **Windows only:** `pywin32` package
  ```bash
  pip install pywin32
  ```

**Usage:**
```bash
cd "/Users/eimis/Documents/HACKTHONS-2025/IBM HACKTHON /Prompt2Form-main"
python3 change_timestamps.py
```

## What Gets Modified?

Both scripts will modify timestamps for:
- ✅ All project files (.js, .jsx, .ts, .tsx, .json, .md, etc.)
- ✅ All directories
- ✅ Configuration files
- ✅ Source code files

Both scripts will **EXCLUDE**:
- ❌ node_modules/
- ❌ .git/
- ❌ __pycache__/
- ❌ .venv/ and venv/
- ❌ dist/ and build/
- ❌ The timestamp scripts themselves

## Platform-Specific Notes

### macOS
- Uses `touch` command for modification time
- Uses `SetFile` command for creation time
- Full support for both creation and modification dates
- Requires Xcode Command Line Tools

### Linux/Unix
- Uses `touch` command
- **Note:** Linux doesn't support changing birth time (creation time)
- Only modification time will be changed

### Windows
- Uses Python's `win32file` API
- Full support for both creation and modification dates
- Requires `pywin32` package

## Example Output

```
================================================================================
🔧 TIMESTAMP MODIFICATION SCRIPT (macOS)
================================================================================

📁 Project Directory: /Users/eimis/Documents/HACKTHONS-2025/IBM HACKTHON /Prompt2Form-main
📅 Creation Date: November 22, 2025 00:00:00
📅 Modification Date: November 23, 2025 00:00:00

⚠️  WARNING: This will modify timestamps for ALL files and folders!
   (excluding node_modules, .git, and other build directories)

❓ Do you want to proceed? (y/n): y

🚀 Starting timestamp modification...

================================================================================

📁 Processing directory: ./backend
   ✅ Updated (creation & modification)
📄 Processing file: ./backend/server.js
   ✅ Updated (creation & modification)
...

================================================================================
📊 SUMMARY
================================================================================
Total directories processed: 45
Successfully updated directories: 45
Failed directories: 0

Total files processed: 234
Successfully updated files: 234
Failed files: 0

✨ Operation completed!
================================================================================
```

## Safety Features

Both scripts include:
1. **Confirmation prompt** - You must confirm before making changes
2. **Exclusion lists** - Automatically skips node_modules, .git, etc.
3. **Self-skip** - Won't modify the timestamp scripts themselves
4. **Progress feedback** - Shows what's being processed
5. **Summary report** - Shows success/failure counts

## Troubleshooting

### "SetFile: command not found" (macOS)

Install Xcode Command Line Tools:
```bash
xcode-select --install
```

### "Permission denied" error

Make the script executable:
```bash
chmod +x change_timestamps.sh
# or
chmod +x change_timestamps.py
```

### Python script fails on Windows

Install the required package:
```bash
pip install pywin32
```

### Need to run on specific subdirectory only?

Edit the script and modify the `root_dir` variable (Python) or change to the desired directory before running (Bash).

## Reverting Changes

**Important:** These scripts cannot automatically revert changes. If you need to preserve original timestamps:

1. **Before running:** Create a backup or use git to save original timestamps
2. **Git users:** You can restore file modification times from git:
   ```bash
   git ls-files | xargs -I {} git log -1 --format="%ai {}" {} | \
   while read date time tz file; do
     touch -d "$date $time" "$file"
   done
   ```

## Support

For issues or questions about these scripts, refer to the project documentation or contact the development team.

---

**Created for:** IBM watsonx Hackathon 2025 - Prompt2Form Project
**Last Updated:** November 23, 2025
