import os
import re

BASE_PACKAGE = "src.python_backend"

def fix_imports_in_file(filepath):
    with open(filepath, "r") as f:
        content = f.read()

    # Replace from modules.*
    content = re.sub(
        r"from\s+modules(\.[\w_\.]+)\s+import",
        rf"from {BASE_PACKAGE}.modules\1 import",
        content,
    )
    # Replace from core.*
    content = re.sub(
        r"from\s+core(\.[\w_\.]+)\s+import",
        rf"from {BASE_PACKAGE}.core\1 import",
        content,
    )
    # Replace from utils.*
    content = re.sub(
        r"from\s+utils(\.[\w_\.]+)\s+import",
        rf"from {BASE_PACKAGE}.utils\1 import",
        content,
    )

    with open(filepath, "w") as f:
        f.write(content)

def main():
    backend_dir = os.path.join(os.path.dirname(__file__), "src", "python_backend")
    for root, dirs, files in os.walk(backend_dir):
        for file in files:
            if file.endswith(".py"):
                filepath = os.path.join(root, file)
                fix_imports_in_file(filepath)
                print(f"Updated imports in {filepath}")

if __name__ == "__main__":
    main()