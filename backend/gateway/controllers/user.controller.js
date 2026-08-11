export const getCurrentUser = async (req, res) => {
    try {
        return res.status(200).json({ user: req.user });
    } catch (error) {
        console.error("Error fetching current user:", error);
        return res.status(500).json({
            message: `Failed to fetch current user due to ${error.message}`,
        });
    }
}
