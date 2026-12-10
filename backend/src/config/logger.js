//mechanism to store or capture activities or events that is happening inside an application 

import winston from "winston";

const logger = winston.createLogger({
    level: "http",//type of event
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
    ),
    transports: [
        new winston.transports.Console(),
        new winston.transports.File({ filename: "error.log", level: "error" }),
        new winston.transports.File({ filename: "combine.log" }),
    ],
});
export default logger