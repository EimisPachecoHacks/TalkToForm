#!/usr/bin/env python3
"""
Script to change creation and modification dates for all files and folders
in the Prompt2Form project.

Creation Date: November 22, 2025
Modification Date: November 23, 2025
"""

import os
import sys
from datetime import datetime
from pathlib import Path

# Platform-specific imports
if sys.platform == 'darwin':  # macOS
    import subprocess
elif sys.platform == 'win32':  # Windows
    import pywintypes
    import win32file
    import win32con
else:  # Linux and other Unix-like systems
    import subprocess


def set_mac_timestamps(file_path, creation_date, modification_date):
    """
    Set timestamps on macOS using touch and SetFile commands.

    Args:
        file_path: Path to the file or directory
        creation_date: datetime object for creation date
        modification_date: datetime object for modification date
    """
    try:
        # Format dates for touch command (YYYYMMDDhhmm.ss)
        mod_time = modification_date.strftime("%Y%m%d%H%M.%S")

        # Set modification time using touch
        subprocess.run(['touch', '-mt', mod_time, str(file_path)], check=True)

        # Set creation time using SetFile (requires Xcode Command Line Tools)
        # Format: MM/DD/YYYY HH:MM:SS
        create_time = creation_date.strftime("%m/%d/%Y %H:%M:%S")
        try:
            subprocess.run(['SetFile', '-d', create_time, str(file_path)], check=True)
            return True
        except FileNotFoundError:
            # If SetFile is not available, try using touch -t for both
            print("⚠️  SetFile not found. Install Xcode Command Line Tools for full timestamp control.")
            print("   Using touch command only (modification time only).")
            return False
    except Exception as e:
        print(f"❌ Error setting timestamps for {file_path}: {e}")
        return False


def set_linux_timestamps(file_path, creation_date, modification_date):
    """
    Set timestamps on Linux/Unix systems.

    Note: Linux doesn't support changing birth time (creation time) easily.
    This will only change modification and access times.

    Args:
        file_path: Path to the file or directory
        creation_date: datetime object (not used on Linux)
        modification_date: datetime object for modification date
    """
    try:
        # Format date for touch command (YYYYMMDDhhmm.ss)
        mod_time = modification_date.strftime("%Y%m%d%H%M.%S")

        # Set modification and access time using touch
        subprocess.run(['touch', '-mt', mod_time, str(file_path)], check=True)

        print(f"⚠️  Note: Linux doesn't support changing creation time. Only modification time changed.")
        return True
    except Exception as e:
        print(f"❌ Error setting timestamps for {file_path}: {e}")
        return False


def set_windows_timestamps(file_path, creation_date, modification_date):
    """
    Set timestamps on Windows systems.

    Args:
        file_path: Path to the file or directory
        creation_date: datetime object for creation date
        modification_date: datetime object for modification date
    """
    try:
        # Convert datetime to Windows FILETIME format
        creation_time = pywintypes.Time(creation_date)
        modification_time = pywintypes.Time(modification_date)
        access_time = pywintypes.Time(modification_date)

        # Open file handle
        handle = win32file.CreateFile(
            str(file_path),
            win32con.GENERIC_WRITE,
            win32con.FILE_SHARE_READ | win32con.FILE_SHARE_WRITE | win32con.FILE_SHARE_DELETE,
            None,
            win32con.OPEN_EXISTING,
            win32con.FILE_FLAG_BACKUP_SEMANTICS,  # Required for directories
            None
        )

        # Set the timestamps
        win32file.SetFileTime(handle, creation_time, access_time, modification_time)
        handle.close()

        return True
    except Exception as e:
        print(f"❌ Error setting timestamps for {file_path}: {e}")
        return False


def change_timestamps(root_dir, creation_date, modification_date, exclude_dirs=None):
    """
    Recursively change timestamps for all files and folders.

    Args:
        root_dir: Root directory to start from
        creation_date: datetime object for creation date
        modification_date: datetime object for modification date
        exclude_dirs: Set of directory names to exclude (e.g., node_modules, .git)
    """
    if exclude_dirs is None:
        exclude_dirs = {'node_modules', '.git', '__pycache__', '.venv', 'venv', 'dist', 'build'}

    root_path = Path(root_dir)
    total_files = 0
    total_dirs = 0
    success_files = 0
    success_dirs = 0

    print(f"🔍 Scanning directory: {root_path}")
    print(f"📅 Creation Date: {creation_date.strftime('%B %d, %Y %H:%M:%S')}")
    print(f"📅 Modification Date: {modification_date.strftime('%B %d, %Y %H:%M:%S')}")
    print(f"🚫 Excluding: {', '.join(exclude_dirs)}")
    print("\n" + "="*80 + "\n")

    # Select appropriate function based on platform
    if sys.platform == 'darwin':
        set_timestamps = set_mac_timestamps
        platform_name = "macOS"
    elif sys.platform == 'win32':
        set_timestamps = set_windows_timestamps
        platform_name = "Windows"
    else:
        set_timestamps = set_linux_timestamps
        platform_name = "Linux/Unix"

    print(f"🖥️  Platform: {platform_name}\n")

    # Walk through all directories and files
    for current_dir, dirs, files in os.walk(root_path, topdown=True):
        current_path = Path(current_dir)

        # Filter out excluded directories
        dirs[:] = [d for d in dirs if d not in exclude_dirs]

        # Process current directory
        if current_path != root_path:  # Skip root directory itself
            total_dirs += 1
            rel_path = current_path.relative_to(root_path)
            print(f"📁 Processing directory: {rel_path}")

            if set_timestamps(current_path, creation_date, modification_date):
                success_dirs += 1
                print(f"   ✅ Updated")
            else:
                print(f"   ❌ Failed")

        # Process files in current directory
        for filename in files:
            file_path = current_path / filename
            total_files += 1
            rel_path = file_path.relative_to(root_path)

            # Skip this script itself
            if file_path.name == 'change_timestamps.py':
                print(f"📄 Skipping: {rel_path} (this script)")
                continue

            print(f"📄 Processing file: {rel_path}")

            if set_timestamps(file_path, creation_date, modification_date):
                success_files += 1
                print(f"   ✅ Updated")
            else:
                print(f"   ❌ Failed")

    # Print summary
    print("\n" + "="*80)
    print("📊 SUMMARY")
    print("="*80)
    print(f"Total directories processed: {total_dirs}")
    print(f"Successfully updated directories: {success_dirs}")
    print(f"Failed directories: {total_dirs - success_dirs}")
    print(f"\nTotal files processed: {total_files}")
    print(f"Successfully updated files: {success_files}")
    print(f"Failed files: {total_files - success_files}")
    print(f"\n✨ Operation completed!")


def main():
    """Main function to run the timestamp change script."""
    # Define the target dates
    # November 22, 2025 at 00:00:00
    creation_date = datetime(2025, 11, 22, 0, 0, 0)

    # November 23, 2025 at 00:00:00
    modification_date = datetime(2025, 11, 23, 0, 0, 0)

    # Get the project root directory (where this script is located)
    script_dir = Path(__file__).parent

    print("="*80)
    print("🔧 TIMESTAMP MODIFICATION SCRIPT")
    print("="*80)
    print(f"\nProject Directory: {script_dir}")
    print(f"\n⚠️  WARNING: This will modify timestamps for ALL files and folders!")
    print(f"   (excluding node_modules, .git, and other build directories)")

    # Ask for confirmation
    response = input("\n❓ Do you want to proceed? (yes/no): ").strip().lower()

    if response not in ['yes', 'y']:
        print("\n❌ Operation cancelled.")
        return

    print("\n🚀 Starting timestamp modification...\n")

    # Run the timestamp change
    change_timestamps(script_dir, creation_date, modification_date)


if __name__ == "__main__":
    main()
