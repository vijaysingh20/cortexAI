import { getAuth } from "firebase-admin/auth";
import { firebaseApp } from "../config/firebase.js";
import UserModel from "../models/user.model.js";
import crypto from "crypto";
import redis from "../../../shared/redis/redis.js";

export const Login  = async (req, res) => {
    try {
        const { token } = req.body;
        const decoded = await getAuth(firebaseApp).verifyIdToken(token);
        let user = await UserModel.findOne({
            firebaseUid: decoded.uid 
        });

        if(!user) {
            user = await UserModel.create({
                firebaseUid: decoded.uid,
                name: decoded.name,
                email: decoded.email,
                avatar: decoded.picture
            });
        }

        const sessionId = crypto.randomUUID();

        await redis.set(`session-${sessionId}`, JSON.stringify({
            userId: user._id,
            name: user.name,
            email: user.email,
            avatar: user.avatar
        }), "EX", 60 * 60 * 24 * 7); // 7 days expiration

        res.cookie("session", sessionId, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            maxAge: 1000 * 60 * 60 * 24 * 7 // 7 days
        });

        return res.status(200).json({
            message: "Login successful",
            user: user
        });
    } catch (error) {
        console.error("Error during login:", error);
        return res.status(500).json({
            message: `Login failed due to ${error.message}`,
        });
    }
}

export const Logout = async (req, res) => {
    try {
        const sessionId = req.cookies?.session;
        if (!sessionId) {
            return res.status(400).json({ message: "No session found" });
        }
        await redis.del(`session-${sessionId}`);

        // Options must match the ones used when the cookie was set.
        res.clearCookie("session", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict"
        });
        return res.status(200).json({ message: "Logout successful" });
    } catch (error) {
        console.error("Error during logout:", error);
        return res.status(500).json({
            message: `Logout failed due to ${error.message}`,
        });
    }
}