import React from "react";
import { motion } from "framer-motion";

const preferredSlots = [
  { id: 1, label: "Skin", selected: null },
  { id: 2, label: "Backbling", selected: null },
  { id: 3, label: "Pickaxe", selected: null },
  { id: 4, label: "Glider", selected: null },
  { id: 5, label: "Contrail", selected: null },
  { id: 6, label: "Emote", selected: null },
];

const Shop: React.FC = () => {
  return (
    <>
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{
          type: "tween",
          duration: 0.3,
        }}
        className="w-[calc(100vw-64px)] ml-16 h-screen flex flex-col px-7 pt-5 justify-start items-start overflow-y-auto"
      >
        <div className="w-full flex flex-col gap-5 py-5 z-10 h-full">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-white mb-1">Itemshop</h1>
            <p className="text-white/40 text-sm">Select your preferred items</p>
          </div>

          <div className="grid grid-cols-3 gap-6 w-full max-w-2xl">
            {preferredSlots.map((slot) => (
              <div
                key={slot.id}
                className="bg-white/5 border border-white/10 rounded-lg p-4 hover:bg-white/10 transition-colors cursor-pointer min-h-[120px] flex flex-col items-center justify-center"
              >
                <h3 className="text-white font-semibold text-sm">{slot.label}</h3>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </>
  );
};

export default Shop;
