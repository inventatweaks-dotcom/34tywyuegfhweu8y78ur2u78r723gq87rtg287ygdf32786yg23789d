import React, { useState, useEffect } from "react";
import GlassContainer from "../components/Global/GlassContainer";
import { ChevronLeft, ChevronRight, Trophy } from "lucide-react";
import { useAuthStore } from "@/zustand/AuthStore";
import Inventa from "@/inventa";

interface LeaderboardEntry {
  rank: number;
  id: string;
  userId: string;
  username: string;
  displayName: string;
  avatar: string;
  score: number;
  wins: number;
  kills: number;
  gamesPlayed: number;
  kd: number;
  winRate: number;
}

const Leaderboards: React.FC = () => {
  const { account: authUser } = useAuthStore();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [userRank, setUserRank] = useState<LeaderboardEntry | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const pageLimit = 10;

  useEffect(() => {
    fetchLeaderboard();
  }, [page]);

  useEffect(() => {
    if (authUser?.AccountID) {
      fetchUserRank();
    }
  }, [authUser]);

  const fetchLeaderboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await Inventa.getLeaderboard({ page, limit: pageLimit });
      // Add rank to entries
      const entriesWithRank = data.entries.map((entry: any, index: number) => ({
        ...entry,
        rank: (page - 1) * pageLimit + index + 1,
      }));
      setEntries(entriesWithRank);
      setTotalPages(data.totalPages);
    } catch (err: any) {
      setError(err.message || "Failed to load leaderboard");
    } finally {
      setLoading(false);
    }
  };

  const fetchUserRank = async () => {
    if (!authUser?.AccountID) return;
    try {
      const data = await Inventa.getMyRank(authUser.AccountID);
      setUserRank(data);
    } catch (err) {
      console.error("Failed to fetch user rank:", err);
    }
  };

  const goToPage = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
    }
  };

  // const goToUserRankPage = () => {
  //   if (!userRank?.rank || userRank.rank <= 0) return;
  //   const targetPage = Math.ceil(userRank.rank / pageLimit);
  //   if (targetPage >= 1 && targetPage <= totalPages) {
  //     setPage(targetPage);
  //   }
  // };

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-white mb-8 flex items-center gap-3">
          <Trophy className="h-10 w-10 text-yellow-400" />
          Leaderboard
        </h1>

        {/* User Rank Card */}
        {authUser && userRank && (
          <GlassContainer className="mb-8 p-4 bg-gradient-to-r from-blue-900/50 to-purple-900/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-full bg-white/20 flex items-center justify-center">
                  <img
                    src={userRank.avatar || "/StellarStar.png"}
                    alt="avatar"
                    className="h-10 w-10 rounded-full"
                  />
                </div>
                <div>
                  <p className="text-white font-semibold">{userRank.displayName}</p>
                  <p className="text-white/60 text-sm">Your Stats</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-yellow-400">#{userRank.rank}</p>
                <p className="text-white/60 text-sm">{userRank.score} points</p>
              </div>
              <div className="flex gap-6 text-center">
                <div>
                  <p className="text-white font-bold">{userRank.wins}</p>
                  <p className="text-white/60 text-xs">Wins</p>
                </div>
                <div>
                  <p className="text-white font-bold">{userRank.kills}</p>
                  <p className="text-white/60 text-xs">Kills</p>
                </div>
                <div>
                  <p className="text-white font-bold">{userRank.kd}</p>
                  <p className="text-white/60 text-xs">K/D</p>
                </div>
                <div>
                  <p className="text-white font-bold">{userRank.winRate}%</p>
                  <p className="text-white/60 text-xs">Win Rate</p>
                </div>
              </div>
            </div>
          </GlassContainer>
        )}

        {/* Leaderboard Table */}
        <GlassContainer className="overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-64 text-red-400">
              {error}
            </div>
          ) : (
            <>
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left p-4 text-white/60 font-medium">Rank</th>
                    <th className="text-left p-4 text-white/60 font-medium">Player</th>
                    <th className="text-right p-4 text-white/60 font-medium">Score</th>
                    <th className="text-right p-4 text-white/60 font-medium">Wins</th>
                    <th className="text-right p-4 text-white/60 font-medium">Kills</th>
                    <th className="text-right p-4 text-white/60 font-medium">K/D</th>
                    <th className="text-right p-4 text-white/60 font-medium">Win %</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => (
                    <tr
                      key={entry.id}
                      className={`border-b border-white/5 hover:bg-white/5 ${
                        authUser?.AccountID === entry.userId ? "bg-blue-500/20" : ""
                      }`}
                    >
                      <td className="p-4">
                        <span
                          className={`text-lg font-bold ${
                            entry.rank === 1
                              ? "text-yellow-400"
                              : entry.rank === 2
                              ? "text-gray-300"
                              : entry.rank === 3
                              ? "text-amber-600"
                              : "text-white"
                          }`}
                        >
                          #{entry.rank}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-white/20 overflow-hidden">
                            <img
                              src={entry.avatar || "/StellarStar.png"}
                              alt={entry.username}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div>
                            <p className="text-white font-medium">{entry.displayName}</p>
                            <p className="text-white/50 text-sm">@{entry.username}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-right text-white font-semibold">
                        {entry.score.toLocaleString()}
                      </td>
                      <td className="p-4 text-right text-white">{entry.wins}</td>
                      <td className="p-4 text-right text-white">{entry.kills}</td>
                      <td className="p-4 text-right text-white">{entry.kd}</td>
                      <td className="p-4 text-right text-white">{entry.winRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Pagination */}
              <div className="flex items-center justify-between p-4 border-t border-white/10">
                <button
                  onClick={() => goToPage(page - 1)}
                  disabled={page === 1}
                  className="p-2 rounded-lg bg-white/10 text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/20"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <div className="flex items-center gap-2">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const pageNum = i + 1;
                    return (
                      <button
                        key={pageNum}
                        onClick={() => goToPage(pageNum)}
                        className={`w-10 h-10 rounded-lg ${
                          page === pageNum
                            ? "bg-blue-600 text-white"
                            : "bg-white/10 text-white hover:bg-white/20"
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => goToPage(page + 1)}
                  disabled={page === totalPages}
                  className="p-2 rounded-lg bg-white/10 text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/20"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </>
          )}
        </GlassContainer>
      </div>
    </div>
  );
};

export default Leaderboards;
