#!/bin/bash

################################################################################
# Timestamp Modification Script for macOS
# Changes creation and modification dates for all files and folders
#
# Creation Date: November 22, 2025 00:00:00
# Modification Date: November 23, 2025 00:00:00
################################################################################

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Target dates
CREATION_DATE="11/22/2025 00:00:00"
MODIFICATION_DATE="202511230000.00"  # Format: YYYYMMDDhhmm.ss

# Directories to exclude
EXCLUDE_DIRS=("node_modules" ".git" "__pycache__" ".venv" "venv" "dist" "build")

# Counters
total_files=0
success_files=0
total_dirs=0
success_dirs=0

echo "================================================================================"
echo "🔧 TIMESTAMP MODIFICATION SCRIPT (macOS)"
echo "================================================================================"
echo ""
echo "📁 Project Directory: $(pwd)"
echo "📅 Creation Date: November 22, 2025 00:00:00"
echo "📅 Modification Date: November 23, 2025 00:00:00"
echo ""
echo "⚠️  WARNING: This will modify timestamps for ALL files and folders!"
echo "   (excluding node_modules, .git, and other build directories)"
echo ""

# Check if SetFile is available
if ! command -v SetFile &> /dev/null; then
    echo -e "${YELLOW}⚠️  SetFile command not found!${NC}"
    echo "   SetFile is required to change creation dates on macOS."
    echo "   Install Xcode Command Line Tools:"
    echo "   xcode-select --install"
    echo ""
    read -p "❓ Continue with modification date only? (y/n): " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo -e "${RED}❌ Operation cancelled.${NC}"
        exit 1
    fi
    USE_SETFILE=false
else
    USE_SETFILE=true
    echo -e "${GREEN}✅ SetFile command found${NC}"
fi

echo ""
read -p "❓ Do you want to proceed? (y/n): " -n 1 -r
echo ""
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${RED}❌ Operation cancelled.${NC}"
    exit 1
fi

echo ""
echo "🚀 Starting timestamp modification..."
echo ""
echo "================================================================================"
echo ""

# Function to check if directory should be excluded
should_exclude() {
    local dir_name="$1"
    for exclude in "${EXCLUDE_DIRS[@]}"; do
        if [[ "$dir_name" == "$exclude" ]]; then
            return 0
        fi
    done
    return 1
}

# Function to process a file or directory
process_item() {
    local item="$1"
    local item_type="$2"  # "file" or "directory"

    # Skip this script itself
    if [[ "$(basename "$item")" == "change_timestamps.sh" ]] || \
       [[ "$(basename "$item")" == "change_timestamps.py" ]]; then
        echo -e "${YELLOW}⏭️  Skipping: $item (this script)${NC}"
        return
    fi

    if [[ "$item_type" == "file" ]]; then
        echo -e "${BLUE}📄 Processing file:${NC} $item"
        ((total_files++))
    else
        echo -e "${BLUE}📁 Processing directory:${NC} $item"
        ((total_dirs++))
    fi

    # Set modification time using touch
    if touch -mt "$MODIFICATION_DATE" "$item" 2>/dev/null; then
        # Set creation time using SetFile (if available)
        if [[ "$USE_SETFILE" == true ]]; then
            if SetFile -d "$CREATION_DATE" "$item" 2>/dev/null; then
                echo -e "   ${GREEN}✅ Updated (creation & modification)${NC}"
                if [[ "$item_type" == "file" ]]; then
                    ((success_files++))
                else
                    ((success_dirs++))
                fi
            else
                echo -e "   ${YELLOW}⚠️  Modification time updated, creation time failed${NC}"
            fi
        else
            echo -e "   ${GREEN}✅ Updated (modification only)${NC}"
            if [[ "$item_type" == "file" ]]; then
                ((success_files++))
            else
                ((success_dirs++))
            fi
        fi
    else
        echo -e "   ${RED}❌ Failed${NC}"
    fi
}

# Process all directories first (bottom-up to ensure parent dirs are updated last)
while IFS= read -r -d '' dir; do
    # Get directory name
    dir_name="$(basename "$dir")"

    # Check if should be excluded
    if should_exclude "$dir_name"; then
        echo -e "${YELLOW}🚫 Excluding directory: $dir${NC}"
        continue
    fi

    process_item "$dir" "directory"
done < <(find . -type d -not -path "." -print0 | sort -rz)

echo ""
echo "================================================================================"
echo ""

# Process all files
while IFS= read -r -d '' file; do
    # Get parent directory name to check exclusion
    parent_dir="$(dirname "$file")"
    excluded=false

    # Check if file is in an excluded directory
    for exclude in "${EXCLUDE_DIRS[@]}"; do
        if [[ "$parent_dir" == *"/$exclude"* ]] || [[ "$parent_dir" == "./$exclude"* ]]; then
            excluded=true
            break
        fi
    done

    if [[ "$excluded" == true ]]; then
        continue
    fi

    process_item "$file" "file"
done < <(find . -type f -print0 | sort -z)

# Print summary
echo ""
echo "================================================================================"
echo "📊 SUMMARY"
echo "================================================================================"
echo "Total directories processed: $total_dirs"
echo "Successfully updated directories: $success_dirs"
echo "Failed directories: $((total_dirs - success_dirs))"
echo ""
echo "Total files processed: $total_files"
echo "Successfully updated files: $success_files"
echo "Failed files: $((total_files - success_files))"
echo ""
echo -e "${GREEN}✨ Operation completed!${NC}"
echo "================================================================================"
