import * as THREE from 'three';

export class SourceMovement {
    constructor(camera) {
        this.camera = camera;
        
        // Physics constants (matching Unity implementation)
        this.gravity = -20.0;
        this.groundDistance = 0.4;
        this.moveSpeed = 7.0;
        this.runAcceleration = 14.0;
        this.runDeacceleration = 10.0;
        this.airAcceleration = 2.0;
        this.airDeacceleration = 2.0;
        this.airControl = 0.3;
        this.sideStrafeAcceleration = 50.0;
        this.sideStrafeSpeed = 1.0;
        this.jumpSpeed = 8.0;
        this.friction = 3.0;
        
        // State variables
        this.playerVelocity = new THREE.Vector3(0, 0, 0);
        this.isGrounded = false;
        this.wishJump = false;
        this.jumpQueue = false;
        this.playerTopVelocity = 0;
        this.playerFriction = 0;
        
        // Movement input
        this.moveInput = { x: 0, z: 0 };
        
        // Temp vectors for calculations
        this.wishdir = new THREE.Vector3();
        this.moveDirectionNorm = new THREE.Vector3();
        this.tempVec = new THREE.Vector3();
    }
    
    setMovementInput(x, z) {
        this.moveInput.x = x;
        this.moveInput.z = z;
    }
    
    queueJump(jumpPressed) {
        // se pular pressionado e estiver no chão, pula imediatamente
        if (jumpPressed && this.isGrounded) {
            this.wishJump = true;
        }

        if (this.isGrounded && this.jumpQueue) {
            this.wishJump = true;
            this.jumpQueue = false;
        }
    }
    
    accelerate(wishdir, wishspeed, accel, deltaTime) {
        const currentspeed = this.playerVelocity.dot(wishdir);
        const addspeed = wishspeed - currentspeed;
        
        if (addspeed <= 0) return;
        
        let accelspeed = accel * deltaTime * wishspeed;
        if (accelspeed > addspeed) {
            accelspeed = addspeed;
        }
        
        this.playerVelocity.x += accelspeed * wishdir.x;
        this.playerVelocity.z += accelspeed * wishdir.z;
    }
    
    airMove(deltaTime) {
        // Get wish direction from camera and input
        this.wishdir.set(this.moveInput.x, 0, this.moveInput.z);
        
        // Transform direction relative to camera
        const forward = new THREE.Vector3();
        const right = new THREE.Vector3();
        this.camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();
        right.crossVectors(this.camera.up, forward).normalize();
        
        const transformedWishdir = new THREE.Vector3();
        transformedWishdir.addScaledVector(right, this.moveInput.x);
        transformedWishdir.addScaledVector(forward, this.moveInput.z);
        
        let wishspeed = transformedWishdir.length();
        wishspeed *= 7.0;
        
        transformedWishdir.normalize();
        this.moveDirectionNorm.copy(transformedWishdir);
        
        const wishspeed2 = wishspeed;
        let accel;
        
        if (this.playerVelocity.dot(transformedWishdir) < 0) {
            accel = this.airDeacceleration;
        } else {
            accel = this.airAcceleration;
        }
        
        // Side strafing logic
        if (this.moveInput.x === 0 && this.moveInput.z !== 0) {
            if (wishspeed > this.sideStrafeSpeed) {
                wishspeed = this.sideStrafeSpeed;
            }
            accel = this.sideStrafeAcceleration;
        }
        
        this.accelerate(transformedWishdir, wishspeed, accel, deltaTime);
        this.applyAirControl(transformedWishdir, wishspeed2, deltaTime);
        
        // Apply gravity
        this.playerVelocity.y += this.gravity * deltaTime;
    }
    
    applyAirControl(wishdir, wishspeed, deltaTime) {
        // Can't control movement if not moving forward or backward
        if (this.moveInput.x === 0 || wishspeed === 0) return;
        
        const zspeed = this.playerVelocity.y;
        this.playerVelocity.y = 0;
        
        const speed = this.playerVelocity.length();
        this.playerVelocity.normalize();
        
        const dot = this.playerVelocity.dot(wishdir);
        let k = 32;
        k *= this.airControl * dot * dot * deltaTime;
        
        // Change direction while maintaining speed
        if (dot > 0) {
            this.playerVelocity.x = this.playerVelocity.x * speed + wishdir.x * k;
            this.playerVelocity.y = this.playerVelocity.y * speed + wishdir.y * k;
            this.playerVelocity.z = this.playerVelocity.z * speed + wishdir.z * k;
            
            this.playerVelocity.normalize();
            this.moveDirectionNorm.copy(this.playerVelocity);
        }
        
        this.playerVelocity.x *= speed;
        this.playerVelocity.y = zspeed;
        this.playerVelocity.z *= speed;
    }
    
    groundMove(deltaTime) {
        // Apply friction unless queuing jump
        if (!this.wishJump) {
            this.applyFriction(1.0, deltaTime);
        } else {
            this.applyFriction(0, deltaTime);
        }
        
        // Get wish direction
        this.wishdir.set(this.moveInput.x, 0, this.moveInput.z);
        
        // Transform direction relative to camera
        const forward = new THREE.Vector3();
        const right = new THREE.Vector3();
        this.camera.getWorldDirection(forward);
        forward.y = this.camera.up.y ;
        forward.normalize();
        right.crossVectors(this.camera.up, forward).normalize();
        
        const transformedWishdir = new THREE.Vector3();
        transformedWishdir.addScaledVector(right, this.moveInput.x);
        transformedWishdir.addScaledVector(forward, this.moveInput.z);
        transformedWishdir.normalize();
        
        this.moveDirectionNorm.copy(transformedWishdir);
        
        let wishspeed = transformedWishdir.length();
        wishspeed *= this.moveSpeed;
        
        this.accelerate(transformedWishdir, wishspeed, this.runAcceleration, deltaTime);
        
        // Reset gravity velocity
        this.playerVelocity.y = 0;
        
        // Handle jumping
        if (this.wishJump) {
            console.log("1");
            this.playerVelocity.y = this.jumpSpeed;
            this.wishJump = false;
        }
    }
    
    applyFriction(t, deltaTime) {
        this.tempVec.copy(this.playerVelocity);
        this.tempVec.y = 0;
        
        const speed = this.tempVec.length();
        let drop = 0;
        
        if (this.isGrounded) {
            const control = speed < this.runDeacceleration ? this.runDeacceleration : speed;
            drop = control * this.friction * deltaTime * t;
        }
        
        let newspeed = speed - drop;
        this.playerFriction = newspeed;
        
        if (newspeed < 0) newspeed = 0;
        if (speed > 0) newspeed /= speed;
        
        this.playerVelocity.x *= newspeed;
        this.playerVelocity.z *= newspeed;
    }
    
    update(deltaTime, keysPressed) {
        // Set movement input based on keys
        let x = 0, z = 0;
        if (keysPressed['d']) x -= 1;
        if (keysPressed['a']) x += 1;
        if (keysPressed['w']) z += 1;
        if (keysPressed['s']) z -= 1;
        
        this.setMovementInput(x, z);
        
        // Handle jump input
        this.queueJump(keysPressed[' ']);
        
        // Movement logic
        if (this.isGrounded) {
            this.groundMove(deltaTime);
        } else {
            this.airMove(deltaTime);
        }
        
        // Move camera
        this.camera.position.x += this.playerVelocity.x * deltaTime;
        this.camera.position.z += this.playerVelocity.z * deltaTime;
        this.camera.position.y += this.playerVelocity.y * deltaTime;
        
        // Ground check
        if (this.camera.position.y < 1.8) {
            this.camera.position.y = 1.8;
            this.playerVelocity.y = 0;
            this.isGrounded = true;
        } else {
            this.isGrounded = false;
        }
        
        // Calculate top velocity
        const horizontalVel = new THREE.Vector3(this.playerVelocity.x, 0, this.playerVelocity.z);
        if (horizontalVel.length() > this.playerTopVelocity) {
            this.playerTopVelocity = horizontalVel.length();
        }
    }
    
    getHorizontalSpeed() {
        return Math.sqrt(this.playerVelocity.x * this.playerVelocity.x + this.playerVelocity.z * this.playerVelocity.z);
    }
}
