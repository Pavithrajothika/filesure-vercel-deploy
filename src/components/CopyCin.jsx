import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export default function CopyCin({ cin }) {
  const [result, setResult] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(cin);
      setResult('Copied');
    } catch {
      setResult('Copy failed. Select the CIN instead.');
    }
  };
  return (
    <>
      <button type="button" className="icon-button" aria-label={`Copy CIN ${cin}`} onClick={copy} onBlur={() => setResult('')}>
        {result === 'Copied' ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
      </button>
      <span className="small muted" role="status">{result}</span>
    </>
  );
}
