import Lobby from '@/components/ui/Lobby';

export default function Home() {
  return (
    <div className="max-w-7xl mx-auto">
      <div className="text-center mb-12 pt-8">
        <h1 className="text-5xl font-bold mb-4">
          <span className="bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500 bg-clip-text text-transparent">
            Lobster Racing
          </span>
        </h1>
        <p className="text-xl text-gray-400 max-w-lg mx-auto">
          6 lobsters. 1 winner. Bet SOL against your friends and watch the race unfold in 3D.
        </p>
        <div className="flex items-center justify-center gap-6 mt-6 text-sm text-gray-500">
          <span>🎲 Purely Random</span>
          <span>💰 Winner Takes Pool</span>
          <span>⚡ Fast Payouts</span>
        </div>
      </div>
      <Lobby />
    </div>
  );
}
