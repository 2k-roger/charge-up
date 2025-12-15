import { BrowserRouter, HashRouter, Routes, Route } from "react-router-dom";
import Layout from "@/components/Layout";
import Home from "@/pages/Home";
import Calendar from "@/pages/Calendar";
import Statistics from "@/pages/Statistics";
import Profile from "@/pages/Profile";
import Settings from "@/pages/Settings";
import Search from "@/pages/Search";

export default function App() {
  const isHBuilder = typeof window !== "undefined" && (window.location.protocol === "file:" || (window as any).plus);
  const RouterComp = isHBuilder ? HashRouter : BrowserRouter;
  return (
    <RouterComp>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/statistics" element={<Statistics />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/search" element={<Search />} />
        </Routes>
      </Layout>
    </RouterComp>
  );
}
