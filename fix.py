import re
import os

file_path = r"c:\Users\sed23\OneDrive\Desktop\SEBAS\Proyecto\AstraWignsMobile\src\screens\Public\AstraWingsXScreen.tsx"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Replace <BlurView ...> with <View ...> and remove intensity/tint
# But the simplest is just to blindly replace <BlurView and </BlurView>
content = re.sub(r'<BlurView\s+intensity=\{[^\}]+\}\s+tint=\{[^\}]+\}\s+', '<View ', content)
content = content.replace('<BlurView', '<View')
content = content.replace('</BlurView>', '</View>')

# Remove LinearGradient completely
content = re.sub(r'<LinearGradient[^>]*/>', '', content)
content = re.sub(r'<LinearGradient[^>]*>.*?</LinearGradient>', '', content, flags=re.DOTALL)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Fixed AstraWingsXScreen.tsx")
