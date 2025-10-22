import React from 'react';
import { Card } from '@/components/ui/card';

interface Props {
  flags: {
    channelConnected: boolean;
    stateLoaded: boolean;
    presenceEstablished: boolean;
    isMyTurn: boolean;
  };
  connectionReady: boolean;
  engineInteractive: boolean;
  serverSeq?: number;
  stateVersion?: number;
  stateHash?: string;
  setupStage?: string;
  currentPlayer?: number;
}

export const MultiplayerTimeline: React.FC<Props> = ({
  flags,
  connectionReady,
  engineInteractive,
  serverSeq,
  stateVersion,
  stateHash,
  setupStage,
  currentPlayer,
}) => {
  if (!import.meta.env.DEV) return null;
  return (
    <div className="fixed bottom-4 right-4 z-50 w-[300px]">
      <Card className="p-3 text-xs glass-panel">
        <div className="font-semibold mb-2">MP Timeline</div>
        <div className="grid grid-cols-2 gap-1">
          <span>channelConnected</span><span className={flags.channelConnected? 'text-green-500':'text-red-500'}>{String(flags.channelConnected)}</span>
          <span>stateLoaded</span><span className={flags.stateLoaded? 'text-green-500':'text-red-500'}>{String(flags.stateLoaded)}</span>
          <span>presence</span><span className={flags.presenceEstablished? 'text-green-500':'text-red-500'}>{String(flags.presenceEstablished)}</span>
          <span>isMyTurn</span><span className={flags.isMyTurn? 'text-green-500':'text-yellow-500'}>{String(flags.isMyTurn)}</span>
          <span>connReady(400ms)</span><span className={connectionReady? 'text-green-500':'text-red-500'}>{String(connectionReady)}</span>
          <span>interactive</span><span className={engineInteractive? 'text-green-500':'text-red-500'}>{String(engineInteractive)}</span>
          <span>server_seq</span><span>{serverSeq ?? '-'}</span>
          <span>state_ver</span><span>{stateVersion ?? '-'}</span>
          <span>setup_stage</span><span>{setupStage ?? '-'}</span>
          <span>current_player</span><span>{currentPlayer ?? '-'}</span>
          <span>hash</span><span className="truncate">{stateHash?.slice(0,8) ?? '-'}</span>
        </div>
      </Card>
    </div>
  );
};

export default MultiplayerTimeline;
