
const Prediction = require("../models/Prediction");
const User = require("../models/User");

const getMatchLeaderboard = async (matchId) => {
    const leaderboard = await Prediction.aggregate([
        {
            $match: {
                matchId,
                status: "settled"
            }
        },
        {
            $group: {
                _id: "$userId",
                totalPoints: { $sum: "$points" },
                correctPredictions: {
                    $sum: {
                        $cond: [
                            { $eq: ["$points", 10] },
                            1,
                            0
                        ]
                    }
                },
                totalPredictions: { $sum: 1 }
            }
        },
        {
            $sort: {
                totalPoints: -1,
                correctPredictions: -1
            }
        },
        {
            $lookup: {
                from: "users",
                localField: "_id",
                foreignField: "_id",
                as: "user"
            }
        },
        {
            $unwind: "$user"
        },
        {
            $project: {
                _id: 0,
                userId: "$_id",
                name: "$user.name",
                totalPoints: 1,
                correctPredictions: 1,
                totalPredictions: 1
            }
        }
    ]);

    return leaderboard;
};

module.exports = { getMatchLeaderboard };
