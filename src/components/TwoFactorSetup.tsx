import { useState } from "react";
import { firebaseService } from "@/integrations/firebase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Shield, ShieldCheck, Copy, Loader2 } from "lucide-react";

interface TwoFactorSetupProps { isEnabled: boolean; onStatusChange: () => void; }

export function TwoFactorSetup({ isEnabled, onStatusChange }: TwoFactorSetupProps) {
  const [open,setOpen]=useState(false); const [step,setStep]=useState<"start"|"verify">("start");
  const [loading,setLoading]=useState(false); const [disableCode,setDisableCode]=useState(""); const [qrCode,setQrCode]=useState(""); const [secret,setSecret]=useState(""); const [factorId,setFactorId]=useState(""); const [verifyCode,setVerifyCode]=useState("");

  const reset=()=>{setStep("start");setQrCode("");setSecret("");setFactorId("");setVerifyCode("");setDisableCode("");};

  const enroll=async()=>{
    setLoading(true);
    try{
      const {data,error}=await firebaseService.auth.mfa.enroll({factorType:"totp",friendlyName:"PawPal Authenticator"});
      if(error)throw error;
      if(data){setQrCode(data.totp.qr_code);setSecret(data.totp.secret);setFactorId(data.id);setStep("verify");}
    }catch(error:any){toast.error(error?.message||"Failed to set up 2FA");}finally{setLoading(false);}
  };

  const verify=async()=>{
    if(!/^\d{6}$/.test(verifyCode)){toast.error("Enter the 6-digit code");return;}
    setLoading(true);
    try{
      const {data,error}=await firebaseService.auth.mfa.challenge({factorId});
      if(error)throw error;
      const {error:verifyError}=await firebaseService.auth.mfa.verify({factorId,challengeId:data.id,code:verifyCode});
      if(verifyError)throw verifyError;
      toast.success("Two-factor authentication enabled!");
      setOpen(false);reset();onStatusChange();
    }catch(error:any){toast.error(error?.message||"Invalid verification code");}finally{setLoading(false);}
  };

  const disable=async()=>{
    setLoading(true);
    try{
      if(!/^\d{6}$/.test(disableCode)) throw new Error("Enter the current 6-digit authenticator code.");
      const {data,error}=await firebaseService.auth.mfa.listFactors(); if(error)throw error;
      const factor=data?.totp?.find(f=>f.status==="verified");
      if(!factor)throw new Error("No verified authenticator found.");
      const {data:challenge,error:challengeError}=await firebaseService.auth.mfa.challenge({factorId:factor.id});
      if(challengeError)throw challengeError;
      const {error:verifyError}=await firebaseService.auth.mfa.verify({factorId:factor.id,challengeId:challenge.id,code:disableCode});
      if(verifyError)throw verifyError;
      const {error:unenrollError}=await firebaseService.auth.mfa.unenroll({factorId:factor.id});
      if(unenrollError)throw unenrollError;
      setOpen(false);reset();onStatusChange();
    }catch(error:any){toast.error(error?.message||"Failed to disable 2FA");}finally{setLoading(false);}
  };

  return <Dialog open={open} onOpenChange={v=>{setOpen(v);if(!v)reset();}}>
    <DialogTrigger asChild><Button variant={isEnabled?"outline":"default"} size="sm">{isEnabled?<><ShieldCheck size={16}/>Manage 2FA</>:<><Shield size={16}/>Enable 2FA</>}</Button></DialogTrigger>
    <DialogContent className="sm:max-w-md">
      <DialogHeader><DialogTitle className="flex items-center gap-2"><Shield className="text-primary" size={20}/>{isEnabled?"Manage Two-Factor Authentication":"Set Up Two-Factor Authentication"}</DialogTitle>
      <DialogDescription>{isEnabled?"Your authenticator app protects sign-in with a second factor.":"Use a TOTP authenticator app to protect your PawPal account."}</DialogDescription></DialogHeader>
      {isEnabled&&step==="start"?<div className="space-y-4"><div className="p-4 rounded-xl bg-mint-light/50 dark:bg-mint/20"><div className="flex items-center gap-2 font-medium"><ShieldCheck size={20}/>2FA is enabled</div></div><div className="space-y-2"><Label htmlFor="disable-code">Current authenticator code</Label><Input id="disable-code" inputMode="numeric" autoComplete="one-time-code" value={disableCode} onChange={e=>setDisableCode(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="000000" maxLength={6} className="text-center font-mono tracking-widest"/></div><Button variant="destructive" onClick={disable} disabled={loading||disableCode.length!==6} className="w-full">{loading?<Loader2 className="animate-spin" size={16}/>:null}Disable 2FA</Button></div>
      :step==="start"?<Button onClick={enroll} disabled={loading} className="w-full">{loading?<Loader2 className="animate-spin" size={16}/>:<Shield size={16}/>}Set Up 2FA</Button>
      :<div className="space-y-4">
        {qrCode&&<img src={qrCode} alt="2FA QR code" className="mx-auto rounded-lg border bg-white p-2" width={200} height={200}/>}
        <div className="space-y-2"><Label>Manual setup key</Label><div className="flex gap-2"><Input value={secret} readOnly className="font-mono text-xs"/><Button variant="outline" size="icon" onClick={()=>{navigator.clipboard.writeText(secret);toast.success("Secret copied");}}><Copy size={16}/></Button></div></div>
        <div className="space-y-2"><Label htmlFor="verify-code">Authenticator code</Label><Input id="verify-code" inputMode="numeric" autoComplete="one-time-code" value={verifyCode} onChange={e=>setVerifyCode(e.target.value.replace(/\D/g,"").slice(0,6))} className="text-center text-2xl tracking-widest font-mono" maxLength={6}/></div>
        <Button onClick={verify} disabled={loading||verifyCode.length!==6} className="w-full">{loading?<Loader2 className="animate-spin" size={16}/>:null}Verify & Enable</Button>
      </div>}
    </DialogContent>
  </Dialog>;
}
