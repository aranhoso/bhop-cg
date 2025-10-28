class PlayerMovementWithStrafes {
    constructor() {
        var withspeed2;
        var gravity = -20.0;
        var wishspeed;

        var GroundDistance = 0.4;
        var moveSpeed = 7.0; // Ground move speed
        var runAcceleration = 14.0;
        var runDeacceleration = 10.0;
        
        var airAcceleration = 2.0;
        var airDeacceleration = 2.0;
        var airControl = 0.3;
        var sideStrafeAcceleration = 50.0;
        var sideStrafeSpeed = 1.0;
        var jumpSpeed = 8.0;
        var friction = 6.0;

        var playerTopVelocity = 0;
        var playerFriction = 0.0;

        var addspeed;
        var accelspeed;
        var currentspeed;
        var zspeed; // Vertical speed
        var speed; // Horizontal speed
        var dot;
        var k;
        var accel;
        var newspeed;
        var control;
        var drop;

        var JumpQueue; // bool
        var wishJump; // bool

        var moveDirection = new THREE.Vector3();
        var moveDirectionNorm = new THREE.Vector3();
        var playerVelocity = new THREE.Vector3();
        var wishDirection = new THREE.Vector3();
        var vec = new THREE.Vector3(); // Copy vector for the player's velocity at the apply friction function;

        var playView; // Transform

        var udp = new THREE.Vector3(); // Tempvar for the top velocity calculation  
        
        function Update() {
            moved = player.position - lastPos;
            lastPos = player.position; // Figure out player position in WebGL
            PlayerVel = moved / Time.fixedDeltaTime; // Cron expressions in WebGL??
        }
        
    }


}
