import type { DriverEntity } from "@/core/entity/driverEntity";
import { Mapper } from "@/core/mappers/mappers";
import { HttpServerError } from "@/errors/errors";
import { BusRequest } from "@/http/request/busRequest";
import { UserRequest } from "@/http/request/userRequest";
import { getRequiredAccessToken } from "./sessionTokenService";

const DriverService = {
  async me(): Promise<DriverEntity> {
    const token = await getRequiredAccessToken();
    const user = await UserRequest.me(token);
    let vehicle = null;

    try {
      vehicle = await BusRequest.getBusByDriver(token, user.id);
    } catch (error: unknown) {
      if (!(error instanceof HttpServerError && error.status === 404)) {
        throw error;
      }
    }

    return Mapper.driver.toEntity(user, vehicle);
  },
};

export { DriverService };
