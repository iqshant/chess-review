import Header from "./components/Header.jsx";
import BoardStage from "./components/BoardStage.jsx";
import PGNInputPanel from "./components/PGNInputPanel.jsx";
import ReviewTimeline from "./components/ReviewTimeline.jsx";

export default function App() {
  return (
    <div className="flex min-h-screen flex-col bg-void">
      <Header />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 p-6 lg:flex-row">
        {/* Center column: board + PGN input */}
        <div className="flex w-full flex-col gap-4 lg:max-w-[560px]">
          <BoardStage />
          <PGNInputPanel />
        </div>

        {/* Sidebar: accuracy + move timeline */}
        <div className="flex w-full flex-1 lg:min-h-0">
          <ReviewTimeline />
        </div>
      </main>
    </div>
  );
}
