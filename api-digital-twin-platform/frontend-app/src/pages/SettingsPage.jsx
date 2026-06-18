import React from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import TopBar from '../components/layout/TopBar';

const SettingsPage = () => {
    return (
        <DashboardLayout>
            <TopBar title="Platform Settings" subtitle="CONFIGURATION AND INTEGRATIONS" />
            <div className="p-8">
                <div className="bg-white/5 p-8 border-2 border-white/10 flex flex-col items-center justify-center text-center h-64">
                    <h3 className="text-xl font-bold uppercase tracking-widest text-white mb-4">Configuration</h3>
                    <p className="text-muted-text text-sm">Manage API keys, team members, and alert integrations (Slack, GitHub).</p>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default SettingsPage;
