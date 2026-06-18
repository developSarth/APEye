import React from 'react';

const ZombieTable = ({ zombies }) => {
    // Uses light theme styling from the landing page dashboard showcase
    return (
        <div className="bg-white rounded-2xl border border-black/5 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-black/5">
                <h3 className="text-sm font-bold uppercase tracking-widest text-black">Detected Zombie APIs</h3>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead>
                        <tr className="bg-black/[0.02] text-[10px] uppercase tracking-widest font-bold text-black/40">
                            <th className="px-6 py-4">Endpoint</th>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4 text-right">Last Activity</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-black/5">
                        {zombies && zombies.length > 0 ? (
                            zombies.map((z, idx) => (
                                <tr key={idx} className="text-xs font-mono text-black">
                                    <td className="px-6 py-4">{z.path}</td>
                                    <td className="px-6 py-4">
                                        <span className="flex items-center gap-1.5">
                                            <span className="w-1.5 h-1.5 rounded-full bg-orange-500"></span>ZOMBIE
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right text-black/40">{z.last_active || "Unknown"}</td>
                                </tr>
                            ))
                        ) : (
                            <tr className="text-xs font-mono text-black">
                                <td colSpan="3" className="px-6 py-8 text-center text-black/40">No zombie APIs detected.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default ZombieTable;
