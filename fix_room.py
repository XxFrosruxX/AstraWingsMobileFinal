import re

files = [
    r"c:\Users\sed23\OneDrive\Desktop\SEBAS\Proyecto\AstraWignsMobile\src\screens\Booking\SplitFly\SplitFlyRoomScreen.tsx",
    r"c:\Users\sed23\OneDrive\Desktop\SEBAS\Proyecto\AstraWignsMobile\src\screens\Booking\SplitFly\SplitPaymentScreen.tsx"
]

for file_path in files:
    with open(file_path, "r", encoding="utf-8") as f:
        content = f.read()

    # Remove BlurView imports
    content = re.sub(r"import BlurView from '\.\./\.\./\.\./components/AndroidSafeBlurView';\n?", "", content)
    content = re.sub(r"import \{ BlurView \} from 'expo-blur';\n?", "", content)
    
    # Replace <BlurView intensity={X} tint={Y} with <View
    content = re.sub(r'<BlurView\s+intensity=\{[^\}]+\}\s+tint=\{[^\}]+\}\s*', '<View ', content)
    content = re.sub(r'<BlurView\s+intensity=\{[^\}]+\}\s+tint="[^"]+"\s*', '<View ', content)
    # Generic replacement for any remaining <BlurView> or </BlurView>
    content = content.replace('<BlurView', '<View')
    content = content.replace('</BlurView>', '</View>')

    # Remove LinearGradient completely (import and tags)
    content = re.sub(r"import \{ LinearGradient \} from 'expo-linear-gradient';\n?", "", content)
    content = re.sub(r'<LinearGradient[^>]*/>', '', content)
    content = re.sub(r'<LinearGradient[^>]*>.*?</LinearGradient>', '', content, flags=re.DOTALL)

    # Flatten shadows in StyleSheet (shadowColor, shadowOpacity, shadowRadius, shadowOffset, elevation)
    # Be careful not to remove properties completely if they are on a line with other things, 
    # but in these files usually they are grouped. Let's just strip shadow and elevation props.
    content = re.sub(r'shadowColor:\s*\'[^\']+\',?\s*', '', content)
    content = re.sub(r'shadowColor:\s*colors\.[a-zA-Z]+,?\s*', '', content)
    content = re.sub(r'shadowOpacity:\s*[^,]+,?\s*', '', content)
    content = re.sub(r'shadowRadius:\s*[^,]+,?\s*', '', content)
    content = re.sub(r'shadowOffset:\s*\{[^}]+\},?\s*', '', content)
    content = re.sub(r'elevation:\s*[^,]+,?\s*', '', content)

    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)

print("Fixed SplitFlyRoomScreen and SplitPaymentScreen")
