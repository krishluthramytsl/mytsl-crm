'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { CheckCircle, XCircle, PenLine, RotateCcw } from 'lucide-react';
import api from '@/lib/api';

interface SigDoc {
  id: string; title: string; signerName: string; signerEmail: string;
  status: string; sentAt?: string; viewedAt?: string; signedAt?: string; declinedAt?: string;
}

export default function SignPage() {
  const { token } = useParams<{ token: string }>();
  const [doc,         setDoc]         = useState<SigDoc | null>(null);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState('');
  const [step,        setStep]        = useState<'view' | 'sign' | 'decline' | 'done'>('view');
  const [declineMsg,  setDeclineMsg]  = useState('');
  const [submitting,  setSubmitting]  = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing   = useRef(false);
  const lastPos   = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!token) return;
    fetch(`/api/v1/signatures/sign/${token}`)
      .then(r => r.ok ? r.json() : Promise.reject(r))
      .then(d => { setDoc(d); setLoading(false); })
      .catch(() => { setError('Signature request not found or has expired.'); setLoading(false); });
  }, [token]);

  function getPos(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect   = canvas.getBoundingClientRect();
    if ('touches' in e) {
      return { x: e.touches[0]!.clientX - rect.left, y: e.touches[0]!.clientY - rect.top };
    }
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function startDraw(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) {
    drawing.current = true;
    lastPos.current = getPos(e);
  }

  function draw(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    e.preventDefault();
    const canvas = canvasRef.current!;
    const ctx    = canvas.getContext('2d')!;
    const pos    = getPos(e);
    ctx.beginPath();
    ctx.moveTo(lastPos.current.x, lastPos.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth   = 2.5;
    ctx.lineCap     = 'round';
    ctx.stroke();
    lastPos.current = pos;
  }

  function clearCanvas() {
    const canvas = canvasRef.current!;
    canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height);
  }

  async function submitSignature() {
    const canvas = canvasRef.current!;
    const signatureData = canvas.toDataURL('image/png');
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/signatures/sign/${token}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signatureData }),
      });
      const d = await res.json();
      setDoc(d);
      setStep('done');
    } catch {
      setError('Failed to submit signature. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function submitDecline() {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/signatures/sign/${token}/decline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: declineMsg }),
      });
      const d = await res.json();
      setDoc(d);
      setStep('done');
    } catch {
      setError('Failed to submit. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <p className="text-gray-500 text-sm">Loading document...</p>
    </div>
  );

  if (error) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-sm text-center p-8">
        <XCircle className="h-10 w-10 text-red-400 mx-auto mb-3" />
        <p className="text-gray-700 font-medium">{error}</p>
      </div>
    </div>
  );

  if (doc?.status === 'signed' && step !== 'done') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-sm text-center p-8">
          <CheckCircle className="h-10 w-10 text-green-500 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-gray-800 mb-1">Already signed</h2>
          <p className="text-sm text-gray-500">This document has already been signed.</p>
        </div>
      </div>
    );
  }

  if (doc?.status === 'declined' && step !== 'done') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-sm text-center p-8">
          <XCircle className="h-10 w-10 text-gray-400 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-gray-800 mb-1">Already declined</h2>
          <p className="text-sm text-gray-500">You have already declined this document.</p>
        </div>
      </div>
    );
  }

  if (step === 'done') {
    const isSigned = doc?.status === 'signed';
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-sm text-center p-8">
          {isSigned
            ? <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
            : <XCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          }
          <h2 className="text-xl font-semibold text-gray-800 mb-2">
            {isSigned ? 'Document signed!' : 'Document declined'}
          </h2>
          <p className="text-sm text-gray-500">
            {isSigned
              ? 'Thank you. The sender has been notified.'
              : 'Your response has been recorded. The sender has been notified.'
            }
          </p>
        </div>
      </div>
    );
  }

  if (step === 'decline') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white rounded-2xl shadow-md p-8 w-full max-w-md space-y-5">
          <h2 className="text-lg font-semibold text-gray-800">Decline document</h2>
          <p className="text-sm text-gray-500">Let the sender know why you're declining.</p>
          <div className="space-y-1.5">
            <Label htmlFor="decline-reason">Reason (optional)</Label>
            <Textarea id="decline-reason" value={declineMsg} onChange={e => setDeclineMsg(e.target.value)}
              placeholder="e.g. Need to review terms first..." className="resize-none h-24 text-sm" />
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setStep('view')}>Go back</Button>
            <Button variant="destructive" className="flex-1" onClick={submitDecline} disabled={submitting}>
              {submitting ? 'Submitting...' : 'Decline document'}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'sign') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white rounded-2xl shadow-md p-8 w-full max-w-lg space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">Sign document</h2>
            <p className="text-sm text-gray-500 mt-1">Draw your signature below using your mouse or finger.</p>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Your signature</Label>
              <button type="button" onClick={clearCanvas} className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600">
                <RotateCcw className="h-3 w-3" />Clear
              </button>
            </div>
            <canvas
              ref={canvasRef}
              width={480}
              height={160}
              className="w-full border-2 border-dashed border-gray-300 rounded-lg bg-gray-50 cursor-crosshair touch-none"
              onMouseDown={startDraw}
              onMouseMove={draw}
              onMouseUp={() => { drawing.current = false; }}
              onMouseLeave={() => { drawing.current = false; }}
              onTouchStart={startDraw}
              onTouchMove={draw}
              onTouchEnd={() => { drawing.current = false; }}
            />
            <p className="text-xs text-gray-400 text-center">Sign above. By signing you agree to the document terms.</p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setStep('view')}>Back</Button>
            <Button className="flex-1" onClick={submitSignature} disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit signature'}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="bg-white rounded-2xl shadow-md p-8 w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="h-12 w-12 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <PenLine className="h-6 w-6 text-blue-500" />
          </div>
          <h1 className="text-xl font-bold text-gray-800">{doc?.title}</h1>
          <p className="text-sm text-gray-500 mt-1">Signature requested from <strong>{doc?.signerName}</strong></p>
        </div>

        <div className="rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray-600 space-y-1">
          <p><span className="font-medium">To:</span> {doc?.signerName} ({doc?.signerEmail})</p>
          {doc?.sentAt && <p><span className="font-medium">Requested on:</span> {new Date(doc.sentAt).toLocaleDateString()}</p>}
        </div>

        <p className="text-xs text-gray-400 text-center">
          By clicking "Sign document" you are agreeing to sign electronically, which is legally binding.
        </p>

        <div className="space-y-2">
          <Button className="w-full" onClick={() => setStep('sign')}>
            <PenLine className="h-4 w-4 mr-2" />Sign document
          </Button>
          <Button variant="ghost" className="w-full text-gray-400 hover:text-red-500" onClick={() => setStep('decline')}>
            Decline
          </Button>
        </div>
      </div>
    </div>
  );
}
