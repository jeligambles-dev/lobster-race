'use client';

import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { useConnection } from '@solana/wallet-adapter-react';
import { LAMPORTS_PER_SOL } from '@solana/web3.js';
import { useEffect, useState } from 'react';

export default function WalletButton() {
  const { publicKey, disconnect, connected } = useWallet();
  const { setVisible } = useWalletModal();
  const { connection } = useConnection();
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    if (!publicKey || !connection) {
      setBalance(null);
      return;
    }

    const fetchBalance = async () => {
      try {
        const bal = await connection.getBalance(publicKey);
        setBalance(bal / LAMPORTS_PER_SOL);
      } catch {
        setBalance(null);
      }
    };

    fetchBalance();
    const interval = setInterval(fetchBalance, 10000);
    return () => clearInterval(interval);
  }, [publicKey, connection]);

  if (!connected || !publicKey) {
    return (
      <button
        onClick={() => setVisible(true)}
        className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold py-2 px-6 rounded-lg transition-all"
      >
        Connect Wallet
      </button>
    );
  }

  const addr = publicKey.toBase58();
  const shortAddr = `${addr.slice(0, 4)}...${addr.slice(-4)}`;

  return (
    <div className="flex items-center gap-3">
      <div className="bg-gray-800 rounded-lg px-4 py-2 flex items-center gap-3">
        <span className="text-green-400 text-sm font-mono">
          {balance !== null ? `${balance.toFixed(2)} SOL` : '...'}
        </span>
        <span className="text-gray-400 text-sm font-mono">{shortAddr}</span>
      </div>
      <button
        onClick={() => disconnect()}
        className="text-gray-400 hover:text-red-400 text-sm transition-colors"
      >
        Disconnect
      </button>
    </div>
  );
}
