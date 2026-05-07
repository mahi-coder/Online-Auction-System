import { motion } from "framer-motion";

interface LiveIndicatorProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
}

export const LiveIndicator = ({ size = "md", showText = true }: LiveIndicatorProps) => {
  const sizeClasses = {
    sm: "w-2 h-2",
    md: "w-3 h-3",
    lg: "w-4 h-4",
  };

  const textSizes = {
    sm: "text-xs",
    md: "text-sm",
    lg: "text-base",
  };

  return (
    <div className="flex items-center gap-2">
      <div className="relative">
        <motion.div
          className={`${sizeClasses[size]} rounded-full bg-destructive`}
          animate={{
            scale: [1, 1.2, 1],
            opacity: [1, 0.7, 1],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        <motion.div
          className={`absolute inset-0 ${sizeClasses[size]} rounded-full bg-destructive`}
          animate={{
            scale: [1, 2, 2],
            opacity: [0.5, 0.2, 0],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: "easeOut",
          }}
        />
      </div>
      {showText && (
        <span className={`font-bold text-destructive uppercase tracking-wider ${textSizes[size]}`}>
          LIVE
        </span>
      )}
    </div>
  );
};
