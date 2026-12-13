/**
 * Talk: the conversation hub. `/talk` lists the scripted role-plays, `/talk/:id` plays one, and
 * `/talk/ai` opens the AI conversation partner (AiPartner.tsx).
 */
import { Link, useParams } from 'react-router-dom';
import { useAi, useContent } from '../state/AppContext';
import { useProgress } from '../state/store';
import { AiPartner } from './AiPartner';
import { RolePlay } from './RolePlay';

export function Talk() {
  const { id } = useParams();
  if (id === 'ai') return <AiPartner />;
  if (id) return <RolePlay key={id} id={id} />;
  return <TalkHome />;
}

function TalkHome() {
  const p = useProgress();
  const content = useContent();
  const ai = useAi();
  return (
    <>
      <h1>Conversations <span className="ko muted">대화</span></h1>
      <Link className="ai-banner" to="/talk/ai">
        <span>✨</span>
        <div>
          <b>AI conversation partner</b>
          <small>Open-ended practice that adapts to you — with corrections and suggested replies{ai.enabled ? '' : ' (needs AI set up on the server)'}</small>
        </div>
        <span className="ns-go">→</span>
      </Link>
      <h2>Role-plays</h2>
      <p className="lead">
        Real situations with branching paths. Start by choosing replies, then level up: <b>type</b> them, then <b>say</b> them out loud.
      </p>
      <div className="story-grid">
        {content.dialogues.map((d) => {
          const u = content.units.find((x) => x.id === d.unit);
          const done = !!p.done.dialogues[d.id];
          return (
            <Link key={d.id} className={`story-tile ${done ? 'done' : ''}`} to={`/talk/${d.id}`}>
              <span className="st-emoji">{d.emoji}</span>
              <b className="ko">{d.title}</b>
              <span>{d.titleEn}</span>
              <small className="muted">{u ? `${u.icon} ${u.title}` : ''}</small>
              {done && <span className="pill ok">✓ done</span>}
            </Link>
          );
        })}
      </div>
    </>
  );
}
