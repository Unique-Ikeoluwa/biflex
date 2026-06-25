import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { hardhat, sepolia } from "wagmi/chains";

export const wagmiConfig = getDefaultConfig({
  appName:   "BiFlex — P2P Lending",
  projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ?? "bf1234abcd5678ef",
  chains:    [sepolia, hardhat],
  ssr:       true,
});
