import { useState, useEffect } from "react";
import { motion } from "framer-motion";

interface CountdownTimerProps {
  endTime: Date;
  onEnd?: () => void;
  size?: "sm" | "md" | "lg";
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export const CountdownTimer = ({ endTime, onEnd, size = "md" }: CountdownTimerProps) => {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [isUrgent, setIsUrgent] = useState(false);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const difference = endTime.getTime() - new Date().getTime();

      if (difference <= 0) {
        onEnd?.();
        return { days: 0, hours: 0, minutes: 0, seconds: 0 };
      }

      setIsUrgent(difference < 60000); // Less than 1 minute

      return {
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60),
      };
    };

    setTimeLeft(calculateTimeLeft());
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, [endTime, onEnd]);

  const sizeClasses = {
    sm: {
      container: "gap-1",
      box: "w-10 h-10 text-sm",
      label: "text-[10px]",
    },
    md: {
      container: "gap-2",
      box: "w-14 h-14 text-lg",
      label: "text-xs",
    },
    lg: {
      container: "gap-3",
      box: "w-20 h-20 text-2xl",
      label: "text-sm",
    },
  };

  const TimeBox = ({ value, label }: { value: number; label: string }) => (
    <div className="flex flex-col items-center">
      <motion.div
        className={`${sizeClasses[size].box} flex items-center justify-center rounded-lg font-bold ${
          isUrgent
            ? "bg-destructive text-destructive-foreground animate-countdown-pulse"
            : "bg-primary text-primary-foreground"
        }`}
        key={value}
        initial={{ scale: 1.1 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.2 }}
      >
        {value.toString().padStart(2, "0")}
      </motion.div>
      <span className={`${sizeClasses[size].label} mt-1 text-muted-foreground uppercase tracking-wider`}>
        {label}
      </span>
    </div>
  );

  return (
    <div className={`flex items-center ${sizeClasses[size].container}`}>
      {timeLeft.days > 0 && <TimeBox value={timeLeft.days} label="Days" />}
      <TimeBox value={timeLeft.hours} label="Hrs" />
      <span className={`${isUrgent ? "text-destructive" : "text-muted-foreground"} font-bold`}>:</span>
      <TimeBox value={timeLeft.minutes} label="Min" />
      <span className={`${isUrgent ? "text-destructive" : "text-muted-foreground"} font-bold`}>:</span>
      <TimeBox value={timeLeft.seconds} label="Sec" />
    </div>
  );
};
