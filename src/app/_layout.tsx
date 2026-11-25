import { View } from "react-native";
import Index from ".";
import "../../global.css";

export default function RootLayout() {
  return (
    <View style={{ flex: 1 }} className="flex-1 bg-[#fffbf7]">
      <Index />
    </View>
  );
}
