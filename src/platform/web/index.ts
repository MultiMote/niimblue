import {
  NiimbotBluetoothClient,
  NiimbotSerialClient,
  type ConnectionInfo,
  type NiimbotAbstractClient,
} from "@mmote/niimbluelib";
import type { ConnectionType } from "$/types";
import type { PlatformConnectOptions, PlatformTransport } from "$/platform/types";

export const platformTransports: PlatformTransport[] = [];

export const createPlatformClient = (type: ConnectionType): NiimbotAbstractClient | undefined => {
  if (type === "bluetooth") {
    return new NiimbotBluetoothClient();
  }

  if (type === "serial") {
    return new NiimbotSerialClient();
  }

  return undefined;
};

/** The web build has no host specific connection options. */
export const connectPlatformClient = (
  client: NiimbotAbstractClient,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  options?: PlatformConnectOptions,
): Promise<ConnectionInfo> => client.connect();

(() => {
  if (NiimbotBluetoothClient.isAvailable()) {
    platformTransports.push({
      type: "bluetooth",
      labelKey: "connector.bluetooth",
      icon: "bluetooth",
    });
  }

  if (NiimbotSerialClient.isAvailable()) {
    platformTransports.push({
      type: "serial",
      labelKey: "connector.serial",
      icon: "usb",
    });
  }
})();
